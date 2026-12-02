// sizefile-exception: Legacy WorkersService; edits expose live workerWallet balance and minimumBalance in getProfile.
import { getMinimumBalance } from '../worker-wallet/wallet.domain';
import { WorkerPresenceDto } from './dto/worker-presence.dto';
import { validateInput } from '../support/domain/validate-input';
import { FaceCoreService } from './face/face-core.service';
import { validFaceResult } from '../../infrastructure/external/ai/face-result';
import {
  Injectable,
  Dependencies,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { eligibleWorkerServiceWhere } from '../worker-services/domain/eligibility';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { FastApiAiClient } from '../../infrastructure/external/ai/fastapi-ai.client';
import { AdminGateway } from '../admin/admin.gateway';
import { OrderGateway } from '../orders/orders.gateway';

@Injectable()
@Dependencies(PrismaService, AdminGateway, FastApiAiClient, FaceCoreService, OrderGateway)
export class WorkersService {
  constructor(prisma, adminGateway, fastApiAiClient, faceCore, orderGateway) {
    this.prisma = prisma;
    this.faceCore = faceCore;
    this.fastApiAiClient = fastApiAiClient;
    this.adminGateway = adminGateway;
    this.orderGateway = orderGateway;
  }

  async getProfile(userId) {
    const workerProfile = await this.prisma.workerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            role: true,
            status: true,
            createdAt: true,
          },
        },
        workerServices: {
          include: {
            service: {
              include: {
                category: true,
                target: true,
              },
            },
          },
        },
        wallet: true,
        workerWallet: true,
      },
    });

    if (!workerProfile) {
      throw new NotFoundException('Không tìm thấy thông tin thợ');
    }

    const [reviewAgg, minimumBalance] = await Promise.all([
      this.prisma.review.aggregate({
        where: { workerId: workerProfile.id },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      getMinimumBalance(this.prisma),
    ]);
    const walletBalance = Number(workerProfile.workerWallet?.balance ?? 0);

    return {
      ...workerProfile,
      walletBalance,
      minimumBalance,
      canAcceptOrders: walletBalance > minimumBalance,
      totalReviews: reviewAgg._count._all,
      ratingAvg:
        reviewAgg._count._all > 0
          ? Number(reviewAgg._avg.rating.toFixed(1))
          : null,
    };
  }

  async updateProfile(userId, dto) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { userId },
    });

    if (!worker) {
      throw new NotFoundException('Không tìm thấy thông tin thợ');
    }

    const {
      fullName,
      avatarUrl,
      bio,
      experienceYears,
      idCardNumber,
      skills,
      currentLat,
      currentLng,
    } = dto;

    return this.prisma.workerProfile.update({
      where: { userId },
      data: {
        ...(fullName !== undefined && { fullName }),
        ...(avatarUrl !== undefined && { avatarUrl }),
        ...(bio !== undefined && { bio }),
        ...(experienceYears !== undefined && { experienceYears }),
        ...(idCardNumber !== undefined && { idCardNumber }),
        ...(skills !== undefined && { skills }),
        ...(currentLat !== undefined && { currentLat: parseFloat(currentLat) }),
        ...(currentLng !== undefined && { currentLng: parseFloat(currentLng) }),
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            status: true,
          },
        },
      },
    });
  }

  async updateServices(userId, dto) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { userId },
    });

    if (!worker) {
      throw new NotFoundException('Không tìm thấy thông tin thợ');
    }

    // Replace semantics are only safe while the application is editable (DRAFT/REJECTED).
    // APPROVED partners add services via POST /workers/me/service-requests (reviewed per service);
    // PENDING profiles are frozen while the admin reviews them.
    if (!['DRAFT', 'REJECTED'].includes(worker.approvalStatus)) {
      throw new ConflictException({
        code: 'SERVICE_LIST_LOCKED',
        message:
          worker.approvalStatus === 'APPROVED'
            ? 'Hồ sơ đã được duyệt. Vui lòng đăng ký thêm dịch vụ trong mục Dịch vụ của tôi.'
            : 'Hồ sơ đang chờ xét duyệt, chưa thể thay đổi dịch vụ.',
      });
    }

    const { serviceIds } = dto;
    if (!Array.isArray(serviceIds)) {
      throw new BadRequestException('serviceIds phải là một mảng');
    }

    // Kiem tra cac dich vu co ton tai trong Service table khong
    const existingServices = await this.prisma.service.findMany({
      where: {
        id: { in: serviceIds },
        isActive: true,
      },
    });

    if (existingServices.length !== serviceIds.length) {
      throw new BadRequestException(
        'Một hoặc nhiều dịch vụ đã chọn không tồn tại hoặc đã ngưng hoạt động',
      );
    }

    // Xoa mapping cu va insert mapping moi trong transaction
    await this.prisma.$transaction(async (tx) => {
      await tx.workerService.deleteMany({
        where: { workerId: worker.id },
      });

      if (serviceIds.length > 0) {
        await tx.workerService.createMany({
          data: serviceIds.map((serviceId) => ({
            workerId: worker.id,
            serviceId,
            isAvailable: true,
          })),
        });
      }
    });

    return this.getProfile(userId);
  }

  async submitApproval(userId) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { userId },
      include: {
        workerServices: true,
      },
    });

    if (!worker) {
      throw new NotFoundException('Không tìm thấy thông tin thợ');
    }

    if (worker.approvalStatus === 'PENDING') {
      throw new BadRequestException(
        'Hồ sơ của bạn đang trong trạng thái chờ xét duyệt',
      );
    }

    if (worker.approvalStatus === 'APPROVED') {
      throw new BadRequestException('Hồ sơ của bạn đã được phê duyệt trước đó');
    }

    // Kiem tra dieu kien nop duyet: Phai co ho ten, CCCD va it nhat 1 dich vu
    if (!worker.fullName || !worker.idCardNumber) {
      throw new BadRequestException(
        'Vui lòng cập nhật đầy đủ Họ tên và Số CCCD/CMND trước khi nộp duyệt',
      );
    }

    if (!worker.workerServices || worker.workerServices.length === 0) {
      throw new BadRequestException(
        'Vui lòng đăng ký ít nhất 1 dịch vụ cung cấp trước khi nộp duyệt',
      );
    }

    const updatedWorker = await this.prisma.workerProfile.update({
      where: { id: worker.id },
      data: {
        approvalStatus: 'PENDING',
      },
    });

    return {
      message:
        'Nộp hồ sơ xét duyệt thành công. Vui lòng chờ quản trị viên phê duyệt.',
      approvalStatus: updatedWorker.approvalStatus,
    };
  }

  async updateAvailability(userId, dto) {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { userId },
      include: {
        user: true,
        workerServices: true,
      },
    });

    if (!worker) {
      throw new NotFoundException('Không tìm thấy thông tin thợ');
    }

    const { isOnline, lat, lng } = dto;
    if (typeof isOnline !== 'boolean') throw new BadRequestException('isOnline phải là boolean');
    if (isOnline && (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180)) {
      throw new BadRequestException('Vui lòng gửi tọa độ GPS hợp lệ');
    }

    if (isOnline === true) {
      // 1. User phai ACTIVE
      if (worker.user.status !== 'ACTIVE') {
        throw new BadRequestException(
          'Tài khoản của bạn hiện đang bị khóa hoặc chưa kích hoạt',
        );
      }

      // 2. Worker phai APPROVED
      if (worker.approvalStatus !== 'APPROVED') {
        throw new BadRequestException(
          'Hồ sơ của bạn chưa được duyệt (trạng thái hiện tại: ' +
            worker.approvalStatus +
            '). Bạn chưa thể bật nhận việc',
        );
      }

      const wallet = await this.prisma.workerWallet.findUnique({ where: { workerId: worker.id } });
      const minimum = await getMinimumBalance(this.prisma);
      if (Number(wallet?.balance || 0) <= minimum)
        throw new BadRequestException(`Ví phải trên ${minimum.toLocaleString('vi-VN')}đ để bật nhận việc. Vui lòng nạp thêm tiền.`);

      // 3. Phai co it nhat 1 dich vu trong WorkerService
      // Same existing rule, but only services that are approved, not paused and still offered count.
      if (
        !(await this.prisma.workerService.count({
          where: eligibleWorkerServiceWhere(worker.id),
        }))
      ) {
        throw new BadRequestException(
          'Bạn chưa có dịch vụ nào đang hoạt động (đã duyệt và đang nhận) để nhận việc',
        );
      }
    }

    const data = { isOnline, ...(isOnline ? { currentLat: lat, currentLng: lng } : {}) };
    const updated = this.faceCore?.enabled()
      ? await this.faceCore.workerTx(userId, async (tx, current) => {
          if (isOnline) {
            const wallet = await tx.workerWallet.findUnique({ where: { workerId: current.id } });
            const minimum = await getMinimumBalance(tx);
            if (Number(wallet?.balance || 0) <= minimum) throw new BadRequestException(`Ví phải trên ${minimum.toLocaleString('vi-VN')}đ để bật nhận việc.`);
            if (current.approvalStatus !== 'APPROVED' || !await tx.workerService.count({ where: eligibleWorkerServiceWhere(current.id) })) throw new BadRequestException('WORKER_NOT_AVAILABLE');
          }
          return tx.workerProfile.update({ where: { id: current.id }, data });
        })
      : await this.prisma.workerProfile.update({ where: { id: worker.id }, data });

    try {
      this.adminGateway?.emitWorkerStatusChanged?.({
        id: worker.id,
        workerId: worker.id,
        userId: worker.userId,
        isOnline: updated.isOnline,
        approvalStatus: worker.approvalStatus,
      });
    } catch (e) {
      // Ignore admin socket error
    }

    try {
      this.orderGateway?.emitNearbyWorkersChanged?.({
        workerId: worker.id,
        userId: worker.userId,
        isOnline: updated.isOnline,
        lat: updated.currentLat ?? worker.currentLat ?? null,
        lng: updated.currentLng ?? worker.currentLng ?? null,
      });
    } catch (e) {
      // Ignore orders socket error
    }

    return {
      message: `Đã ${isOnline ? 'bật' : 'tắt'} trạng thái sẵn sàng nhận việc thành công`,
      isOnline: updated.isOnline,
    };
  }

  async updatePresence(userId, body) {
    const { lat, lng } = validateInput(WorkerPresenceDto, body);
    const worker = await this.prisma.workerProfile.findUnique({ where: { userId }, select: { id: true } });
    if (!worker) throw new NotFoundException('Không tìm thấy thông tin thợ');
    // A late background callback must never undo the worker's explicit OFF switch.
    const { count } = await this.prisma.workerProfile.updateMany({
      where: { id: worker.id, isOnline: true, approvalStatus: 'APPROVED', user: { status: 'ACTIVE' } },
      data: { currentLat: lat, currentLng: lng },
    });
    if (count) this.orderGateway?.emitNearbyWorkersChanged?.({ workerId: worker.id, userId, isOnline: true, lat, lng });
    return { success: true, data: { status: count ? 'ok' : 'ignored', isOnline: count > 0 } };
  }

  async verifyFaceDaily(userId, photoUrl) {
    if (!photoUrl) throw new BadRequestException('Vui lòng chụp ảnh selfie');
    const worker = await this.prisma.workerProfile.findUnique({
      where: { userId }, include: { faceProfile: true },
    });
    if (!worker) throw new NotFoundException('Không tìm thấy hồ sơ thợ');
    const reference = worker.faceProfile?.facePhotoUrl;
    if (!reference) throw new BadRequestException('Hồ sơ chưa có ảnh khuôn mặt đã đăng ký');
    const result = await this.fastApiAiClient.verifyFace(worker.id, photoUrl, reference, { allowFallback: false });
    if (!validFaceResult(result) || result.status !== 'MATCH') {
      throw new BadRequestException('Chưa xác thực được khuôn mặt. Vui lòng thử lại khi AI khả dụng');
    }
    throw new BadRequestException('FACE_PROOF_UNAVAILABLE: Chưa có enrollment và proof đáng tin cậy');
  }

  async findNearby(lat, lng, radius = 15.0) {
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    const parsedRadius = parseFloat(radius) || 15.0;

    if (isNaN(parsedLat) || isNaN(parsedLng)) {
      throw new BadRequestException('Tọa độ lat và lng không hợp lệ');
    }

    try {
      const workers = await this.prisma.$queryRaw`
        SELECT 
          wp.id,
          wp."userId",
          wp."fullName",
          wp."avatarUrl",
          wp."currentLat",
          wp."currentLng",
          wp."ratingAvg",
          wp."totalReviews",
          wp."skills",
          wp."isOnline",
          (6371 * acos(
            LEAST(1.0, GREATEST(-1.0, 
              cos(radians(${parsedLat})) * cos(radians(wp."currentLat")) *
              cos(radians(wp."currentLng") - radians(${parsedLng})) +
              sin(radians(${parsedLat})) * sin(radians(wp."currentLat"))
            ))
          )) AS distance_km
        FROM "worker_profiles" wp
        INNER JOIN "users" u ON u.id = wp."userId"
        WHERE wp."isOnline" = true
          AND wp."approvalStatus" = 'APPROVED'
          AND u."status" = 'ACTIVE'
          AND wp."currentLat" IS NOT NULL
          AND wp."currentLng" IS NOT NULL
          AND (6371 * acos(
            LEAST(1.0, GREATEST(-1.0, 
              cos(radians(${parsedLat})) * cos(radians(wp."currentLat")) *
              cos(radians(wp."currentLng") - radians(${parsedLng})) +
              sin(radians(${parsedLat})) * sin(radians(wp."currentLat"))
            ))
          )) <= ${parsedRadius}
        ORDER BY distance_km ASC
        LIMIT 30;
      `;

      const workerIds = workers.map((w) => w.id).filter(Boolean);
      let completedMap = new Map();
      if (this.prisma.order?.groupBy && workerIds.length > 0) {
        const counts = await this.prisma.order.groupBy({
          by: ['workerId'],
          where: {
            workerId: { in: workerIds },
            status: { in: ['COMPLETED', 'PAID'] },
          },
          _count: { _all: true },
        });
        completedMap = new Map(counts.map((c) => [c.workerId, Number(c._count?._all || 0)]));
      }

      return workers.map((w) => {
        const specialty =
          Array.isArray(w.skills) && w.skills.length > 0
            ? w.skills.join(' • ')
            : 'Sửa điện - nước dân dụng';
        const totalReviews = Number(w.totalReviews || 0);
        return {
          id: w.id,
          fullName: w.fullName || 'Kỹ thuật viên FixGo',
          avatarUrl: w.avatarUrl || null,
          specialty,
          rating: totalReviews > 0 ? Number(w.ratingAvg || 0) : 0,
          totalReviews,
          distanceKm: parseFloat(Number(w.distance_km ?? 0).toFixed(1)),
          isOnline: Boolean(w.isOnline),
          completedJobs: completedMap.get(w.id) || 0,
          latitude: Number(w.currentLat),
          longitude: Number(w.currentLng),
        };
      });
    } catch (err) {
      console.warn('⚠️ [findNearby SQL Warning]:', err.message);
      return [];
    }
  }
}

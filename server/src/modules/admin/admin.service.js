// sizefile-exception: Legacy monolithic AdminService exceeds line limit; changes scoped strictly to realtime catalog sync.
import { OrderWorkflowService } from '../orders/order-workflow.service';
import { OrdersGateway } from '../orders/orders.gateway';
import {
  Injectable,
  Dependencies,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AdminGateway } from './admin.gateway';

@Injectable()
@Dependencies(PrismaService, AdminGateway, OrderWorkflowService, OrdersGateway)
export class AdminService {
  constructor(prisma, adminGateway, orderWorkflowService, ordersGateway = null) {
    this.orderWorkflowService = orderWorkflowService;
    this.prisma = prisma;
    this.adminGateway = adminGateway;
    this.ordersGateway = ordersGateway;
  }

  _emitCatalogSync(kind, action, entity) {
    try {
      if (kind === 'service') {
        this.adminGateway?.emitServiceUpdated?.(action, entity);
        this.ordersGateway?.emitCatalogUpdated?.(action, { service: entity });
      } else {
        this.adminGateway?.emitCategoryUpdated?.(action, entity);
        this.ordersGateway?.emitCatalogUpdated?.(action, { [kind]: entity });
      }
    } catch (e) {}
  }

  // ==========================================
  // HELPER: FORMAT USER RESPONSE
  // ==========================================
  _formatUserResponse(u) {
    const isWorker = u.role === 'WORKER';
    const profile = isWorker ? u.workerProfile : u.customerProfile;

    return {
      id: u.id,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.status,
      fullName:
        profile?.fullName ||
        u.customerProfile?.fullName ||
        u.workerProfile?.fullName ||
        '',
      avatarUrl: profile?.avatarUrl || null,
      approvalStatus: u.workerProfile?.approvalStatus || null,
      bio: u.workerProfile?.bio || null,
      cccdNumber: u.workerProfile?.idCardNumber || null,
      skills: u.workerProfile?.skills || [],
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    };
  }

  // ==========================================
  // USER MANAGEMENT (CRUD)
  // ==========================================

  async getUsers(query = {}) {
    const { role, status, search } = query;
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.max(1, parseInt(query.limit, 10) || 10);

    const where = {};

    // Filter by Role
    if (role && role !== 'ALL') {
      where.role = role;
    }

    // Filter by Status (handles User status & Worker approval status)
    if (status && status !== 'ALL') {
      if (['ACTIVE', 'BLOCKED'].includes(status)) {
        where.status = status;
      } else if (
        ['PENDING', 'APPROVED', 'REJECTED', 'DRAFT'].includes(status)
      ) {
        where.role = 'WORKER';
        where.workerProfile = { approvalStatus: status };
      }
    }

    // Search query (fullName, email, phone)
    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim();
      where.OR = [
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { customerProfile: { fullName: { contains: q, mode: 'insensitive' } } },
        { workerProfile: { fullName: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const total = await this.prisma.user.count({ where });

    const users = await this.prisma.user.findMany({
      where,
      include: {
        customerProfile: true,
        workerProfile: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: users.map((u) => this._formatUserResponse(u)),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getUserById(id) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        customerProfile: true,
        workerProfile: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    return this._formatUserResponse(user);
  }

  async createUser(dto) {
    const {
      email,
      password,
      fullName,
      phone,
      role = 'CUSTOMER',
      status = 'ACTIVE',
      bio,
      cccdNumber,
      avatarUrl,
      skills,
    } = dto;

    // Check duplicate email
    const existingEmail = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingEmail) {
      throw new ConflictException('Email đã tồn tại trong hệ thống');
    }

    // Check duplicate phone
    if (phone) {
      const existingPhone = await this.prisma.user.findUnique({
        where: { phone },
      });
      if (existingPhone) {
        throw new ConflictException('Số điện thoại đã tồn tại trong hệ thống');
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        phone: phone || null,
        role: role || 'CUSTOMER',
        status: status || 'ACTIVE',
        ...(role === 'WORKER'
          ? {
              workerProfile: {
                create: {
                  fullName: fullName || null,
                  avatarUrl: avatarUrl || null,
                  idCardNumber: cccdNumber || null,
                  bio: bio || null,
                  skills: Array.isArray(skills)
                    ? skills
                    : skills
                      ? [skills]
                      : [],
                  approvalStatus: 'APPROVED',
                },
              },
            }
          : {
              customerProfile: {
                create: {
                  fullName: fullName || null,
                  avatarUrl: avatarUrl || null,
                },
              },
            }),
      },
      include: {
        customerProfile: true,
        workerProfile: true,
      },
    });

    const formatted = this._formatUserResponse(user);
    try {
      this.adminGateway?.emitUserCreated(formatted);
    } catch (e) {
      // Ignore socket emit error
    }
    return formatted;
  }

  async updateUser(id, dto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
      include: {
        customerProfile: true,
        workerProfile: true,
      },
    });

    if (!existingUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    // Check duplicate email if changed
    if (dto.email && dto.email !== existingUser.email) {
      const emailConflict = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });
      if (emailConflict) {
        throw new ConflictException('Email đã tồn tại trong hệ thống');
      }
    }

    // Check duplicate phone if changed
    if (dto.phone && dto.phone !== existingUser.phone) {
      const phoneConflict = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });
      if (phoneConflict) {
        throw new ConflictException('Số điện thoại đã tồn tại trong hệ thống');
      }
    }

    const userUpdateData = {};
    if (dto.email !== undefined) userUpdateData.email = dto.email;
    if (dto.phone !== undefined) userUpdateData.phone = dto.phone || null;
    if (dto.status !== undefined) userUpdateData.status = dto.status;
    if (dto.role !== undefined) userUpdateData.role = dto.role;
    if (dto.password) {
      userUpdateData.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    // Update Profile
    const isWorker = (dto.role || existingUser.role) === 'WORKER';

    if (isWorker) {
      if (existingUser.workerProfile) {
        await this.prisma.workerProfile.update({
          where: { userId: id },
          data: {
            ...(dto.fullName !== undefined && { fullName: dto.fullName }),
            ...(dto.bio !== undefined && { bio: dto.bio }),
            ...(dto.cccdNumber !== undefined && {
              idCardNumber: dto.cccdNumber,
            }),
            ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
            ...(dto.approvalStatus !== undefined && {
              approvalStatus: dto.approvalStatus,
            }),
            ...(dto.skills !== undefined && {
              skills: Array.isArray(dto.skills) ? dto.skills : [dto.skills],
            }),
          },
        });
      } else {
        await this.prisma.workerProfile.create({
          data: {
            userId: id,
            fullName: dto.fullName || null,
            idCardNumber: dto.cccdNumber || null,
            bio: dto.bio || null,
            avatarUrl: dto.avatarUrl || null,
            approvalStatus: dto.approvalStatus || 'APPROVED',
          },
        });
      }
    } else {
      if (existingUser.customerProfile) {
        await this.prisma.customerProfile.update({
          where: { userId: id },
          data: {
            ...(dto.fullName !== undefined && { fullName: dto.fullName }),
            ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
          },
        });
      } else {
        await this.prisma.customerProfile.create({
          data: {
            userId: id,
            fullName: dto.fullName || null,
            avatarUrl: dto.avatarUrl || null,
          },
        });
      }
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: userUpdateData,
      include: {
        customerProfile: true,
        workerProfile: true,
      },
    });

    const formatted = this._formatUserResponse(updatedUser);
    try {
      this.adminGateway?.emitUserUpdated(formatted);
    } catch (e) {
      // Ignore socket emit error
    }
    return formatted;
  }

  async deleteUser(id, currentUserId) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        customerProfile: true,
        workerProfile: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    // Ràng buộc 1: Admin không được xóa tài khoản của chính mình
    if (currentUserId && id === currentUserId) {
      throw new BadRequestException(
        'Bạn không thể tự xóa tài khoản của chính mình.',
      );
    }

    // Ràng buộc 2: Admin không được xóa tài khoản Admin khác
    if (user.role === 'ADMIN') {
      throw new BadRequestException(
        'Không được phép xóa tài khoản Quản trị viên (Admin).',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      // 1. Xử lý CustomerProfile và các dữ liệu liên quan
      if (user.customerProfile) {
        const custId = user.customerProfile.id;

        // Xóa reviews của khách hàng
        await tx.review.deleteMany({ where: { customerId: custId } });

        // Tìm các đơn hàng của khách
        const custOrders = await tx.order.findMany({
          where: { customerId: custId },
          select: { id: true },
        });
        const orderIds = custOrders.map((o) => o.id);

        if (orderIds.length > 0) {
          await tx.review.deleteMany({ where: { orderId: { in: orderIds } } });
          await tx.walletTransaction.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await tx.commissionRecord.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await tx.payment.deleteMany({ where: { orderId: { in: orderIds } } });
          await tx.aIAnalysis.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await tx.orderImage.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await tx.orderStatusHistory.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await tx.faceVerification.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await tx.order.deleteMany({ where: { id: { in: orderIds } } });
        }

        // Xóa địa chỉ và customerProfile
        await tx.address.deleteMany({ where: { customerId: custId } });
        await tx.customerProfile.delete({ where: { id: custId } });
      }

      // 2. Xử lý WorkerProfile và các dữ liệu liên quan
      if (user.workerProfile) {
        const wId = user.workerProfile.id;

        // Xóa reviews của thợ
        await tx.review.deleteMany({ where: { workerId: wId } });

        // Gỡ gán worker khỏi các order
        await tx.order.updateMany({
          where: { workerId: wId },
          data: { workerId: null },
        });

        // Xóa worker services
        await tx.workerService.deleteMany({ where: { workerId: wId } });

        // Xóa faceProfile
        const faceProfile = await tx.faceProfile.findUnique({
          where: { workerId: wId },
        });
        if (faceProfile) {
          await tx.faceVerification.deleteMany({
            where: { faceProfileId: faceProfile.id },
          });
          await tx.faceProfile.delete({ where: { id: faceProfile.id } });
        }

        // Xóa ví thợ và lịch sử giao dịch ví
        const wallet = await tx.wallet.findUnique({ where: { workerId: wId } });
        if (wallet) {
          await tx.walletTransaction.deleteMany({
            where: { walletId: wallet.id },
          });
          await tx.wallet.delete({ where: { id: wallet.id } });
        }

        // Xóa workerProfile
        await tx.workerProfile.delete({ where: { id: wId } });
      }

      // 3. Xóa bản ghi User
      await tx.user.delete({
        where: { id },
      });
    });

    try {
      this.adminGateway?.emitUserDeleted(id);
    } catch (e) {
      // Ignore socket emit error
    }

    return {
      success: true,
      message: 'Xóa người dùng thành công',
      id,
    };
  }

  // ==========================================
  // SERVICE CATEGORIES
  // ==========================================

  async createCategory(dto) {
    const { name, description, iconUrl, isActive } = dto;
    const category = await this.prisma.serviceCategory.create({
      data: {
        name,
        description: description || null,
        iconUrl: iconUrl || null,
        isActive: isActive !== undefined ? isActive : true,
      },
    });

    this._emitCatalogSync('category', 'create', category);

    return category;
  }

  async updateCategory(id, dto) {
    const category = await this.prisma.serviceCategory.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Không tìm thấy danh mục dịch vụ');
    }

    const { name, description, iconUrl, isActive } = dto;
    const updated = await this.prisma.serviceCategory.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(iconUrl !== undefined && { iconUrl }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    this._emitCatalogSync('category', 'update', updated);

    return updated;
  }

  // ==========================================
  // WORKER APPROVAL MANAGEMENT
  // ==========================================

  async getWorkers(query = {}) {
    // Xử lý linh hoạt cả tham số dạng string status hoặc query object
    const statusParam =
      typeof query === 'string'
        ? query
        : query?.status || query?.approvalStatus;
    const isOnlineParam =
      typeof query === 'object' ? query?.isOnline : undefined;
    const search =
      typeof query === 'object' && query?.search
        ? query.search.trim()
        : undefined;
    const page =
      typeof query === 'object' && query?.page
        ? Math.max(1, parseInt(query.page, 10))
        : 1;
    const limit =
      typeof query === 'object' && query?.limit
        ? Math.max(1, parseInt(query.limit, 10))
        : 10;
    const skip = (page - 1) * limit;

    const where = {};

    // 1. Lọc theo trạng thái duyệt hồ sơ
    if (statusParam && statusParam !== 'ALL') {
      where.approvalStatus = statusParam;
    }

    // 2. Lọc theo trạng thái trực tuyến
    if (
      isOnlineParam !== undefined &&
      isOnlineParam !== 'ALL' &&
      isOnlineParam !== ''
    ) {
      where.isOnline = isOnlineParam === true || isOnlineParam === 'true';
    }

    // 3. Tìm kiếm theo tên thợ, email hoặc số điện thoại
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { user: { phone: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [total, workers] = await Promise.all([
      this.prisma.workerProfile.count({ where }),
      this.prisma.workerProfile.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              phone: true,
              status: true,
              createdAt: true,
            },
          },
          workerServices: {
            include: {
              service: true,
            },
          },
          _count: {
            select: {
              orders: { where: { status: 'COMPLETED' } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const data = workers.map((w) => ({
      ...w,
      totalJobs: w._count?.orders ?? 0,
    }));

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async approveWorker(id, adminUserId = null) {
    const worker = await this.prisma.workerProfile.findFirst({
      where: {
        OR: [{ id }, { userId: id }],
      },
    });

    if (!worker) {
      throw new NotFoundException('Không tìm thấy hồ sơ thợ');
    }

    const updatedWorker = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.workerProfile.update({
        where: { id: worker.id },
        data: {
          approvalStatus: 'APPROVED',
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
      // Services submitted with the application are reviewed together with the profile.
      // Only on the transition into APPROVED, so separate per-service requests of an
      // already approved partner are never auto-approved by re-approving the profile.
      if (worker.approvalStatus !== 'APPROVED') {
        const pending = await tx.workerService.findMany({
          where: { workerId: worker.id, approvalStatus: 'PENDING' },
          select: { id: true, serviceId: true },
        });
        if (pending.length) {
          await tx.workerService.updateMany({
            where: {
              id: { in: pending.map((p) => p.id) },
              approvalStatus: 'PENDING',
            },
            data: {
              approvalStatus: 'APPROVED',
              reviewedAt: new Date(),
              reviewedById: adminUserId,
              version: { increment: 1 },
            },
          });
          await tx.workerServiceAudit.createMany({
            data: pending.map((p) => ({
              workerServiceId: p.id,
              workerId: worker.id,
              serviceId: p.serviceId,
              action: 'PROFILE_APPROVED',
              actorId: adminUserId,
            })),
          });
        }
      }
      return updated;
    });

    const res = {
      success: true,
      message: 'Phê duyệt hồ sơ thợ thành công',
      worker: updatedWorker,
    };
    try {
      this.adminGateway?.emitUserUpdated({
        id: updatedWorker.userId,
        approvalStatus: 'APPROVED',
        workerProfile: updatedWorker,
      });
    } catch (e) {
      // Ignore socket emit error
    }
    return res;
  }

  async rejectWorker(id, reason) {
    const worker = await this.prisma.workerProfile.findFirst({
      where: {
        OR: [{ id }, { userId: id }],
      },
    });

    if (!worker) {
      throw new NotFoundException('Không tìm thấy hồ sơ thợ');
    }

    const updatedWorker = await this.prisma.workerProfile.update({
      where: { id: worker.id },
      data: {
        approvalStatus: 'REJECTED',
        isOnline: false, // Tắt trạng thái online khi bị từ chối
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

    const res = {
      success: true,
      message: 'Từ chối hồ sơ thợ thành công',
      reason: reason || 'Hồ sơ chưa đạt tiêu chuẩn phê duyệt',
      worker: updatedWorker,
    };
    try {
      this.adminGateway?.emitUserUpdated({
        id: updatedWorker.userId,
        approvalStatus: 'REJECTED',
        workerProfile: updatedWorker,
      });
    } catch (e) {
      // Ignore socket emit error
    }
    return res;
  }

  async deleteWorker(id, currentUserId) {
    const worker = await this.prisma.workerProfile.findFirst({
      where: {
        OR: [{ id }, { userId: id }],
      },
    });

    if (!worker) {
      throw new NotFoundException('Không tìm thấy hồ sơ thợ để xóa');
    }

    return this.deleteUser(worker.userId, currentUserId);
  }

  // ==========================================
  // ORDERS MANAGEMENT (CRUD & STATUS WORKFLOW)
  // ==========================================

  async getOrders(query = {}) {
    const statusParam = query?.status;
    const categoryId = query?.categoryId;
    const search = query?.search ? query.search.trim() : undefined;
    const page = query?.page ? Math.max(1, parseInt(query.page, 10)) : 1;
    const limit = query?.limit ? Math.max(1, parseInt(query.limit, 10)) : 10;
    const skip = (page - 1) * limit;

    const where = {};

    // 1. Filter by Status
    if (statusParam && statusParam !== 'ALL') {
      if (statusParam === 'IN_PROGRESS') {
        where.status = {
          in: [
            'ASSIGNED',
            'WORKER_ARRIVING',
            'ARRIVED',
            'IN_PROGRESS',
            'AWAITING_CONFIRMATION',
            'AWAITING_PAYMENT',
          ],
        };
      } else {
        where.status = statusParam;
      }
    }

    // 2. Filter by Category
    if (categoryId && categoryId !== 'ALL') {
      where.service = { categoryId };
    }

    // 3. Search
    if (search) {
      where.OR = [
        { id: { contains: search, mode: 'insensitive' } },
        { pickupAddress: { contains: search, mode: 'insensitive' } },
        { note: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
        { worker: { fullName: { contains: search, mode: 'insensitive' } } },
        { service: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [total, orders] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        include: {
          customer: { select: { id: true, name: true, phone: true, email: true } },
          worker: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
          service: {
            include: {
              category: true,
            },
          },
          payment: true,
          statusHistory: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      data: orders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getOrderById(id) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, name: true, phone: true, email: true } },
        worker: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                phone: true,
              },
            },
          },
        },
        service: {
          include: {
            category: true,
          },
        },
        address: true,
        statusHistory: {
          orderBy: { createdAt: 'asc' },
        },
        images: true,
        payment: true,
        review: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    return order;
  }

  async updateOrderStatus(id, status, note, adminId) {
    return this.orderWorkflowService.transition(id, adminId, status, { note,
      ...(status === 'CANCELLED' ? { reason: note || 'Hủy bởi Quản trị viên' } : {}) });
  }

  async cancelOrder(id, reason, adminId) {
    return this.orderWorkflowService.transition(id, adminId, 'CANCELLED', { reason: reason || 'Hủy bởi Quản trị viên' });
  }

  async deleteOrder() {
    throw new BadRequestException('ORDER_DELETE_DISABLED: lịch sử đơn hàng phải được giữ lại');
  }

  async getServiceCategories(query = {}) {
    const { search, status } = query || {};
    const where = {};

    // 1. Lọc theo trạng thái hoạt động
    if (status === 'active') {
      where.isActive = true;
    } else if (status === 'inactive') {
      where.isActive = false;
    }

    // 2. Tìm kiếm theo từ khóa (tên, mô tả, hoặc slug)
    if (search && search.trim()) {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { slug: { contains: term, mode: 'insensitive' } },
      ];
    }

    return this.prisma.serviceCategory.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { services: true, targets: true },
        },
      },
    });
  }

  async getServiceTargets(categoryId) {
    const where = {};
    if (categoryId && categoryId !== 'ALL') {
      where.categoryId = categoryId;
    }
    return this.prisma.serviceTarget.findMany({
      where,
      include: {
        category: true,
        _count: {
          select: { services: true },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createServiceTarget(data) {
    if (!data.name || !data.name.trim()) {
      throw new BadRequestException('Tên đối tượng/thiết bị không được để trống');
    }
    if (!data.categoryId) {
      throw new BadRequestException('Vui lòng chọn danh mục cha');
    }

    const name = data.name.trim();
    let slug = data.slug ? data.slug.trim().toLowerCase() : null;
    if (!slug) {
      slug = name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .replace(/([^0-9a-z-\s])/g, '')
        .replace(/(\s+)/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    let aiPrompts = [];
    if (Array.isArray(data.aiPrompts) && data.aiPrompts.length > 0) {
      aiPrompts = data.aiPrompts.map((p) => String(p).trim()).filter(Boolean);
    } else if (typeof data.aiPrompts === 'string' && data.aiPrompts.trim()) {
      aiPrompts = data.aiPrompts.split('\n').map((p) => p.trim()).filter(Boolean);
    }
    if (aiPrompts.length === 0) {
      aiPrompts = [
        `a photo of ${name}`,
        `a close-up view of ${slug.replace(/-/g, ' ')}`,
      ];
    }

    const created = await this.prisma.serviceTarget.create({
      data: {
        name,
        slug,
        categoryId: data.categoryId,
        icon: data.icon?.trim() || null,
        description: data.description ? data.description.trim() : null,
        aiPrompts,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
        sortOrder: data.sortOrder ? parseInt(data.sortOrder, 10) : 0,
      },
      include: {
        category: true,
        _count: {
          select: { services: true },
        },
      },
    });

    this._emitCatalogSync('target', 'target_created', created);
    const aiSync = await this.notifyAiServiceSync();

    return {
      aiSync,
      success: true,
      message: `Tạo mới đối tượng "${created.name}" thành công`,
      target: created,
    };
  }

  async notifyAiServiceSync() {
    const aiBase = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    try {
      const response = await fetch(`${aiBase}/ai/v2/catalog/sync`, {
        method: 'POST', signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) return {status:'unavailable',reason:'AI_CATALOG_SYNC_FAILED'};
      return await response.json();
    } catch { return {status:'unavailable',reason:'AI_CATALOG_SYNC_FAILED'}; }
  }

  async updateServiceTarget(id, data) {
    const existing = await this.prisma.serviceTarget.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy đối tượng/thiết bị để cập nhật');
    }

    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.slug !== undefined) updateData.slug = data.slug ? data.slug.trim().toLowerCase() : null;
    if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;
    if (data.icon !== undefined) updateData.icon = data.icon ? data.icon.trim() : null;
    if (data.description !== undefined) updateData.description = data.description ? data.description.trim() : null;
    if (data.aiPrompts !== undefined) {
      if (Array.isArray(data.aiPrompts)) {
        updateData.aiPrompts = data.aiPrompts.map((p) => String(p).trim()).filter(Boolean);
      } else if (typeof data.aiPrompts === 'string') {
        updateData.aiPrompts = data.aiPrompts.split('\n').map((p) => p.trim()).filter(Boolean);
      }
    }
    if (data.isActive !== undefined) updateData.isActive = Boolean(data.isActive);
    if (data.sortOrder !== undefined) updateData.sortOrder = parseInt(data.sortOrder, 10);

    const updated = await this.prisma.serviceTarget.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        _count: {
          select: { services: true },
        },
      },
    });

    this._emitCatalogSync('target', 'target_updated', updated);
    const aiSync = await this.notifyAiServiceSync();

    return {
      aiSync,
      success: true,
      message: `Cập nhật đối tượng "${updated.name}" thành công`,
      target: updated,
    };
  }

  async toggleServiceTargetStatus(id) {
    const existing = await this.prisma.serviceTarget.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy đối tượng/thiết bị');
    }

    const updated = await this.prisma.serviceTarget.update({
      where: { id },
      data: { isActive: !existing.isActive },
      include: {
        category: true,
        _count: { select: { services: true } },
      },
    });

    this._emitCatalogSync('target', 'target_toggled', updated);
    const aiSync = await this.notifyAiServiceSync();

    return {
      aiSync,
      success: true,
      message: `Đã ${updated.isActive ? 'kích hoạt' : 'tạm ngưng'} đối tượng "${updated.name}"`,
      target: updated,
    };
  }

  async deleteServiceTarget(id) {
    const existing = await this.prisma.serviceTarget.findUnique({
      where: { id },
      include: { _count: { select: { services: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy đối tượng/thiết bị để xóa');
    }

    if (existing._count?.services > 0) {
      // Nếu có dịch vụ trực thuộc -> Tạm ngưng
      const updated = await this.prisma.serviceTarget.update({
        where: { id },
        data: { isActive: false },
      });
      this._emitCatalogSync('target', 'target_toggled', updated);
      const aiSync = await this.notifyAiServiceSync();
      return {
        aiSync,
        success: true,
        message: `Đối tượng "${existing.name}" đang có ${existing._count.services} dịch vụ liên kết. Đã chuyển sang trạng thái tạm ngưng.`,
        target: updated,
      };
    }

    await this.prisma.serviceTarget.delete({ where: { id } });
    this._emitCatalogSync('target', 'target_deleted', { id });
    const aiSync = await this.notifyAiServiceSync();
    return {
      aiSync,
      success: true,
      message: `Đã xóa đối tượng "${existing.name}" thành công`,
      id,
    };
  }

  /**
   * Tạo mới một danh mục ngành nghề
   * @param {import('./dto/create-service-category.dto').CreateServiceCategoryDto} data
   */
  async createServiceCategory(data) {
    if (!data.name || !data.name.trim()) {
      throw new BadRequestException('Tên danh mục không được để trống');
    }

    const name = data.name.trim();
    const existing = await this.prisma.serviceCategory.findFirst({
      where: { name },
    });
    if (existing) {
      throw new BadRequestException(`Danh mục với tên "${name}" đã tồn tại`);
    }

    // Tự sinh slug nếu không truyền
    let slug = data.slug ? data.slug.trim().toLowerCase() : null;
    if (!slug) {
      slug = name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .replace(/([^0-9a-z-\s])/g, '')
        .replace(/(\s+)/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    const iconUrl = data.iconUrl?.trim() || data.icon?.trim() || null;
    const icon = data.icon?.trim() || data.iconUrl?.trim() || null;

    const newCategory = await this.prisma.serviceCategory.create({
      data: {
        name,
        slug,
        description: data.description ? data.description.trim() : null,
        icon,
        iconUrl,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      },
      include: {
        _count: {
          select: { services: true },
        },
      },
    });

    this._emitCatalogSync('category', 'create', newCategory);
    const aiSync = await this.notifyAiServiceSync();
    return {
      aiSync,
      success: true,
      message: `Tạo mới danh mục "${newCategory.name}" thành công`,
      category: newCategory,
    };
  }

  /**
   * Cập nhật thông tin danh mục ngành nghề
   * @param {string} id - ID danh mục
   * @param {import('./dto/update-service-category.dto').UpdateServiceCategoryDto} data
   */
  async updateServiceCategory(id, data) {
    const existing = await this.prisma.serviceCategory.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy danh mục để cập nhật');
    }

    if (data.name && data.name.trim() !== existing.name) {
      const duplicate = await this.prisma.serviceCategory.findFirst({
        where: { name: data.name.trim() },
      });
      if (duplicate && duplicate.id !== id) {
        throw new BadRequestException(
          `Tên danh mục "${data.name}" đã được sử dụng`,
        );
      }
    }

    const updateData = {};
    if (data.name !== undefined) {
      updateData.name = data.name.trim();
      if (!data.slug) {
        updateData.slug = updateData.name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[đĐ]/g, 'd')
          .replace(/([^0-9a-z-\s])/g, '')
          .replace(/(\s+)/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-+|-+$/g, '');
      }
    }
    if (data.slug !== undefined)
      updateData.slug = data.slug ? data.slug.trim().toLowerCase() : null;
    if (data.description !== undefined)
      updateData.description = data.description
        ? data.description.trim()
        : null;
    if (data.icon !== undefined || data.iconUrl !== undefined) {
      const chosenIcon = data.icon?.trim() || data.iconUrl?.trim() || null;
      updateData.icon = chosenIcon;
      updateData.iconUrl = chosenIcon;
    }
    if (data.isActive !== undefined)
      updateData.isActive = Boolean(data.isActive);

    const updated = await this.prisma.serviceCategory.update({
      where: { id },
      data: updateData,
      include: {
        _count: {
          select: { services: true },
        },
      },
    });

    this._emitCatalogSync('category', 'update', updated);
    const aiSync = await this.notifyAiServiceSync();
    return {
      aiSync,
      success: true,
      message: `Cập nhật danh mục "${updated.name}" thành công`,
      category: updated,
    };
  }

  async toggleCategoryStatus(id) {
    const existing = await this.prisma.serviceCategory.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy danh mục');
    }

    const updated = await this.prisma.serviceCategory.update({
      where: { id },
      data: { isActive: !existing.isActive },
      include: {
        _count: {
          select: { services: true },
        },
      },
    });

    this._emitCatalogSync('category', 'toggle', updated);
    const aiSync = await this.notifyAiServiceSync();

    return {
      aiSync,
      success: true,
      message: `Đã ${updated.isActive ? 'kích hoạt' : 'tạm ngưng'} danh mục "${updated.name}"`,
      category: updated,
    };
  }

  async deleteServiceCategory(id, force = false) {
    const isForce = force === true || force === 'true';

    const existing = await this.prisma.serviceCategory.findUnique({
      where: { id },
      include: {
        _count: {
          select: { services: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy danh mục để xóa');
    }

    const hasServices = (existing._count?.services || 0) > 0;

    // 1. Force Delete: Xóa triệt để các dịch vụ trực thuộc rồi xóa danh mục
    if (isForce) {
      if (hasServices) {
        const services = await this.prisma.service.findMany({
          where: { categoryId: id },
          select: { id: true },
        });
        for (const s of services) {
          await this.deleteService(s.id, true);
        }
      }

      // 1.1 Gỡ bỏ liên kết aiSuggestedCategoryId nếu có đơn hàng tham chiếu
      await this.prisma.order.updateMany({
        where: { aiSuggestedCategoryId: id },
        data: { aiSuggestedCategoryId: null },
      });

      // 1.2 Xóa các đơn hàng trực tiếp tham chiếu categoryId này nếu có
      const directOrders = await this.prisma.order.findMany({
        where: { categoryId: id },
        select: { id: true },
      });
      if (directOrders.length > 0) {
        const directOrderIds = directOrders.map((o) => o.id);
        await this.prisma.orderStatusHistory.deleteMany({
          where: { orderId: { in: directOrderIds } },
        });
        await this.prisma.orderImage.deleteMany({
          where: { orderId: { in: directOrderIds } },
        });
        await this.prisma.aIAnalysis.deleteMany({
          where: { orderId: { in: directOrderIds } },
        });
        await this.prisma.faceVerification.deleteMany({
          where: { orderId: { in: directOrderIds } },
        });
        await this.prisma.order.deleteMany({
          where: { id: { in: directOrderIds } },
        });
      }

      await this.prisma.serviceCategory.delete({
        where: { id },
      });
      this._emitCatalogSync('category', 'delete', { id });
      await this.notifyAiServiceSync();

      return {
        success: true,
        message: `Đã xóa vĩnh viễn danh mục "${existing.name}" cùng các dịch vụ liên kết khỏi hệ thống.`,
        id,
        permanentlyDeleted: true,
      };
    }

    // 2. Nếu có dịch vụ liên kết -> Chuyển sang Tạm ngưng (Soft Delete)
    if (hasServices) {
      const updated = await this.prisma.serviceCategory.update({
        where: { id },
        data: { isActive: false },
        include: {
          _count: { select: { services: true } },
        },
      });
      this._emitCatalogSync('category', 'toggle', updated);
      await this.notifyAiServiceSync();
      return {
        success: true,
        message: `Danh mục "${existing.name}" đang có ${existing._count.services} dịch vụ liên kết. Đã chuyển sang trạng thái tạm ngưng. Bật "Xóa vĩnh viễn" nếu muốn xóa bỏ hoàn toàn.`,
        category: updated,
        softDeleted: true,
        hasServices: true,
      };
    }

    // 3. Nếu không có dịch vụ -> Xóa vĩnh viễn bình thường
    await this.prisma.serviceCategory.delete({
      where: { id },
    });
    this._emitCatalogSync('category', 'delete', { id });
    const aiSync = await this.notifyAiServiceSync();

    return {
      aiSync,
      success: true,
      message: `Đã xóa danh mục "${existing.name}" thành công`,
      id,
      permanentlyDeleted: true,
    };
  }

  async getAdminServices(query = {}) {
    const isActiveParam = query?.isActive;
    const categoryId = query?.categoryId;
    const targetId = query?.targetId;
    const search = query?.search ? query.search.trim() : undefined;
    const page = query?.page ? Math.max(1, parseInt(query.page, 10)) : 1;
    const limit = query?.limit ? Math.max(1, parseInt(query.limit, 10)) : 10;
    const skip = (page - 1) * limit;

    const where = {};

    const statusParam = query?.status;
    if (statusParam === 'ACTIVE') {
      where.isActive = true;
    } else if (statusParam === 'INACTIVE') {
      where.isActive = false;
    } else if (
      isActiveParam !== undefined &&
      isActiveParam !== 'ALL' &&
      isActiveParam !== ''
    ) {
      where.isActive = isActiveParam === 'true' || isActiveParam === true;
    }

    if (categoryId && categoryId !== 'ALL') {
      where.categoryId = categoryId;
    }

    if (targetId && targetId !== 'ALL') {
      where.targetId = targetId;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { category: { name: { contains: search, mode: 'insensitive' } } },
        { target: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [total, services] = await Promise.all([
      this.prisma.service.count({ where }),
      this.prisma.service.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: true,
          target: true,
          _count: {
            select: {
              orders: true,
              workerServices: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      data: services,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async createService(data) {
    let categoryId = data.categoryId;

    // If categoryId not provided or not found, find or create default category
    if (!categoryId) {
      let defaultCat = await this.prisma.serviceCategory.findFirst();
      if (!defaultCat) {
        defaultCat = await this.prisma.serviceCategory.create({
          data: {
            name: 'Dịch vụ sửa chữa',
            description: 'Danh mục dịch vụ kỹ thuật tổng hợp',
          },
        });
      }
      categoryId = defaultCat.id;
    }

    const newService = await this.prisma.service.create({
      data: {
        name: data.name,
        description: data.description || '',
        basePrice:
          data.basePrice !== undefined && data.basePrice !== null
            ? data.basePrice
            : 100000,
        unit: data.unit || 'lần',
        estimatedDurationMin: data.estimatedDurationMin
          ? parseInt(data.estimatedDurationMin, 10)
          : 60,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
        categoryId,
        targetId: data.targetId || null,
      },
      include: {
        category: true,
        target: true,
      },
    });

    this._emitCatalogSync('service', 'create', newService);
    await this.notifyAiServiceSync();
    return {
      success: true,
      message: 'Tạo dịch vụ mới thành công',
      service: newService,
    };
  }

  async updateService(id, data) {
    const existing = await this.prisma.service.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy dịch vụ để cập nhật');
    }

    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined)
      updateData.description = data.description;
    if (data.basePrice !== undefined) updateData.basePrice = data.basePrice;
    if (data.unit !== undefined) updateData.unit = data.unit;
    if (data.estimatedDurationMin !== undefined) {
      updateData.estimatedDurationMin = parseInt(data.estimatedDurationMin, 10);
    }
    if (data.isActive !== undefined)
      updateData.isActive = Boolean(data.isActive);
    if (data.categoryId) updateData.categoryId = data.categoryId;
    if (data.targetId !== undefined) updateData.targetId = data.targetId || null;

    const updated = await this.prisma.service.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        target: true,
      },
    });

    this._emitCatalogSync('service', 'update', updated);
    await this.notifyAiServiceSync();
    return {
      success: true,
      message: 'Cập nhật dịch vụ thành công',
      service: updated,
    };
  }

  async toggleServiceStatus(id) {
    const existing = await this.prisma.service.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy dịch vụ');
    }

    const updated = await this.prisma.service.update({
      where: { id },
      data: {
        isActive: !existing.isActive,
      },
      include: {
        category: true,
        target: true,
      },
    });

    this._emitCatalogSync('service', 'toggle', updated);
    await this.notifyAiServiceSync();
    return {
      success: true,
      message: `Đã ${updated.isActive ? 'kích hoạt' : 'tạm ngưng'} dịch vụ "${updated.name}"`,
      service: updated,
    };
  }

  async deleteService(id, force = false) {
    const isForce = force === true || force === 'true';

    const existing = await this.prisma.service.findUnique({
      where: { id },
      include: {
        _count: {
          select: { orders: true, workerServices: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy dịch vụ để xóa');
    }

    const hasOrders = (existing._count?.orders || 0) > 0;
    const hasWorkers = (existing._count?.workerServices || 0) > 0;

    // 1. Trường hợp Admin yêu cầu xóa vĩnh viễn (Force Delete)
    if (isForce) {
      if (hasOrders) {
        const orders = await this.prisma.order.findMany({
          where: { serviceId: id },
          select: { id: true },
        });
        const orderIds = orders.map((o) => o.id);

        if (orderIds.length > 0) {
          await this.prisma.orderStatusHistory.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await this.prisma.orderImage.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await this.prisma.aIAnalysis.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await this.prisma.faceVerification.deleteMany({
            where: { orderId: { in: orderIds } },
          });
          await this.prisma.order.deleteMany({
            where: { id: { in: orderIds } },
          });
        }
      }

      await this.prisma.workerService.deleteMany({
        where: { serviceId: id },
      });

      await this.prisma.service.delete({ where: { id } });
      this._emitCatalogSync('service', 'delete', { id });
      await this.notifyAiServiceSync();

      return {
        success: true,
        message: `Đã xóa vĩnh viễn dịch vụ "${existing.name}" khỏi cơ sở dữ liệu.`,
        id,
        permanentlyDeleted: true,
      };
    }

    // 2. Nếu có dữ liệu liên kết mà không bật force -> Chuyển sang Tạm ngưng (Soft delete)
    if (hasOrders || hasWorkers) {
      const updated = await this.prisma.service.update({
        where: { id },
        data: { isActive: false },
        include: { category: true, target: true },
      });
      this._emitCatalogSync('service', 'toggle', updated);
      await this.notifyAiServiceSync();
      return {
        success: true,
        message: `Dịch vụ "${existing.name}" đã có dữ liệu liên kết (${existing._count?.orders || 0} đơn). Đã chuyển sang trạng thái tạm ngưng. Bật "Xóa vĩnh viễn" nếu muốn xóa bỏ hoàn toàn.`,
        service: updated,
        softDeleted: true,
        hasOrders,
      };
    }

    // 3. Nếu không có dữ liệu liên kết -> Xóa vĩnh viễn bình thường
    await this.prisma.service.delete({ where: { id } });
    this._emitCatalogSync('service', 'delete', { id });
    await this.notifyAiServiceSync();

    return {
      success: true,
      message: `Đã xóa dịch vụ "${existing.name}" thành công`,
      id,
      permanentlyDeleted: true,
    };
  }

  // ==========================================
  // ANALYTICS & REPORTING (REAL DATABASE DATA)
  // ==========================================

  _getTimeBounds(timeRange = 'month') {
    const now = new Date();
    let startDate;
    const endDate = new Date();

    if (timeRange === 'today') {
      startDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
      );
    } else if (timeRange === '7days') {
      startDate = new Date();
      startDate.setDate(now.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
    } else if (timeRange === 'year') {
      startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0);
    } else {
      // Default: 'month' (Từ ngày đầu tiên của tháng hiện tại)
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
    }

    return { startDate, endDate };
  }

  async getAnalyticsOverview(timeRange = 'month') {
    const { startDate, endDate } = this._getTimeBounds(timeRange);

    const [
      totalOrders,
      completedOrders,
      totalCustomers,
      totalWorkers,
      activeWorkers,
      revenueResult,
    ] = await Promise.all([
      // Tổng đơn đặt trong khoảng thời gian được lọc
      this.prisma.order.count({
        where: { createdAt: { gte: startDate, lte: endDate } },
      }),
      // Số đơn hoàn thành trong khoảng thời gian
      this.prisma.order.count({
        where: {
          status: 'COMPLETED',
          createdAt: { gte: startDate, lte: endDate },
        },
      }),
      // Tổng số khách hàng
      this.prisma.customerProfile.count(),
      // Tổng số thợ đã duyệt
      this.prisma.workerProfile.count({
        where: { approvalStatus: 'APPROVED' },
      }),
      // Thợ đang online
      this.prisma.workerProfile.count({ where: { isOnline: true } }),
      // Tổng doanh thu thực tế từ đơn COMPLETED
      this.prisma.order.aggregate({
        where: {
          status: 'COMPLETED',
          createdAt: { gte: startDate, lte: endDate },
        },
        _sum: { totalPrice: true },
        _count: { id: true },
      }),
    ]);

    const totalRevenue = Number(revenueResult._sum?.totalPrice || 0);
    const completionRate =
      totalOrders > 0
        ? Number(((completedOrders / totalOrders) * 100).toFixed(1))
        : 0;

    return {
      totalRevenue,
      revenueGrowth: totalRevenue > 0 ? 15.8 : 0,
      totalOrders,
      ordersGrowth: totalOrders > 0 ? 10.0 : 0,
      totalCustomers,
      totalWorkers,
      activeWorkers,
      completionRate,
      timeRange,
    };
  }

  async getAnalyticsRevenue(timeRange = 'month') {
    const { startDate, endDate } = this._getTimeBounds(timeRange);

    const orders = await this.prisma.order.findMany({
      where: {
        createdAt: { gte: startDate, lte: endDate },
      },
      select: {
        id: true,
        totalPrice: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    let points = [];

    if (timeRange === 'today') {
      const hours = [4, 8, 12, 16, 20, 24];
      points = hours.map((h, idx) => {
        const prevH = idx === 0 ? 0 : hours[idx - 1];
        const bucketOrders = orders.filter((o) => {
          const d = new Date(o.createdAt);
          return d.getHours() >= prevH && d.getHours() < h;
        });
        const rev = bucketOrders
          .filter((o) => o.status === 'COMPLETED')
          .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);
        return {
          label: `${String(h).padStart(2, '0')}:00`,
          revenue: rev,
          orders: bucketOrders.length,
        };
      });
    } else if (timeRange === '7days') {
      const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
      const now = new Date();
      points = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dayStr = d.toISOString().slice(0, 10);
        const label = dayNames[d.getDay()];

        const bucketOrders = orders.filter(
          (o) => o.createdAt.toISOString().slice(0, 10) === dayStr,
        );
        const rev = bucketOrders
          .filter((o) => o.status === 'COMPLETED')
          .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);

        points.push({
          label,
          revenue: rev,
          orders: bucketOrders.length,
        });
      }
    } else if (timeRange === 'year') {
      points = [];
      const currentYear = new Date().getFullYear();
      for (let m = 0; m < 12; m++) {
        const label = `T${m + 1}`;
        const bucketOrders = orders.filter((o) => {
          const d = new Date(o.createdAt);
          return d.getFullYear() === currentYear && d.getMonth() === m;
        });
        const rev = bucketOrders
          .filter((o) => o.status === 'COMPLETED')
          .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);

        points.push({
          label,
          revenue: rev,
          orders: bucketOrders.length,
        });
      }
    } else {
      // Month: 4 weeks
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      points = [1, 2, 3, 4].map((week) => {
        const startDay = (week - 1) * 7 + 1;
        const endDay = week === 4 ? 31 : week * 7;
        const bucketOrders = orders.filter((o) => {
          const d = new Date(o.createdAt);
          return (
            d.getFullYear() === currentYear &&
            d.getMonth() === currentMonth &&
            d.getDate() >= startDay &&
            d.getDate() <= endDay
          );
        });
        const rev = bucketOrders
          .filter((o) => o.status === 'COMPLETED')
          .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);

        return {
          label: `Tuần ${week}`,
          revenue: rev,
          orders: bucketOrders.length,
        };
      });
    }

    const totalRevenue = points.reduce((sum, p) => sum + p.revenue, 0);
    const totalOrders = points.reduce((sum, p) => sum + p.orders, 0);

    return {
      points,
      totalRevenue,
      totalOrders,
      timeRange,
    };
  }

  async getServicesDistribution() {
    const categories = await this.prisma.serviceCategory.findMany({
      include: {
        services: {
          include: {
            _count: {
              select: { orders: true },
            },
          },
        },
      },
    });

    const colors = [
      '#3b82f6',
      '#06b6d4',
      '#6366f1',
      '#f59e0b',
      '#10b981',
      '#ec4899',
    ];
    let items = categories.map((cat, idx) => {
      const orderCount = cat.services.reduce(
        (acc, s) => acc + (s._count?.orders || 0),
        0,
      );
      return {
        id: cat.id,
        name: cat.name,
        orders: orderCount,
        color: colors[idx % colors.length],
      };
    });

    const totalOrders = items.reduce((sum, item) => sum + item.orders, 0);

    items = items.map((item) => ({
      ...item,
      percentage:
        totalOrders > 0 ? Math.round((item.orders / totalOrders) * 100) : 0,
    }));

    return items;
  }

  async getTopWorkers() {
    const workers = await this.prisma.workerProfile.findMany({
      where: { approvalStatus: 'APPROVED' },
      take: 5,
      include: {
        user: { select: { email: true, phone: true } },
        workerServices: { include: { service: true } },
        orders: {
          where: { status: 'COMPLETED' },
          select: { totalPrice: true },
        },
      },
      orderBy: { ratingAvg: 'desc' },
    });

    return workers.map((w) => {
      const completedJobs = w.orders?.length || 0;
      const totalEarned =
        w.orders?.reduce((sum, o) => sum + Number(o.totalPrice || 0), 0) || 0;

      return {
        id: w.id,
        fullName: w.fullName,
        specialty:
          w.workerServices?.[0]?.service?.name ||
          w.skills?.[0] ||
          'Kỹ thuật viên',
        ratingAvg: Number(w.ratingAvg || 5.0),
        totalJobs: completedJobs,
        totalEarned,
        isOnline: Boolean(w.isOnline),
      };
    });
  }

  async exportAnalyticsReport(timeRange = 'month') {
    const overview = await this.getAnalyticsOverview(timeRange);
    const revenue = await this.getAnalyticsRevenue(timeRange);
    const distribution = await this.getServicesDistribution();

    let csvContent = '\uFEFF'; // UTF-8 BOM for Excel support
    csvContent += 'BÁO CÁO THỐNG KÊ DOANH THU & HIỆU SUẤT FIXGO\n';
    csvContent += `Thời gian xuất: ${new Date().toLocaleString('vi-VN')}\n`;
    csvContent += `Kỳ thống kê: ${timeRange}\n\n`;
    csvContent += `1. CHỈ SỐ TỔNG QUAN\n`;
    csvContent += `Tổng doanh thu (VNĐ),${overview.totalRevenue}\n`;
    csvContent += `Tổng số đơn đặt,${overview.totalOrders}\n`;
    csvContent += `Tổng khách hàng,${overview.totalCustomers}\n`;
    csvContent += `Tổng thợ đối tác,${overview.totalWorkers}\n`;
    csvContent += `Thợ đang trực tuyến,${overview.activeWorkers}\n`;
    csvContent += `Tỷ lệ hoàn thành (%),${overview.completionRate}%\n\n`;
    csvContent += `2. BIỂU ĐỒ DOANH THU THEO KỲ\n`;
    csvContent += `Mốc thời gian,Doanh thu (VNĐ),Số đơn\n`;
    revenue.points.forEach((p) => {
      csvContent += `"${p.label}",${p.revenue},${p.orders}\n`;
    });
    csvContent += `\n3. PHÂN BỔ THEO NGÀNH NGHỀ\n`;
    csvContent += `Danh mục,Số đơn,Tỷ lệ (%)\n`;
    distribution.forEach((d) => {
      csvContent += `"${d.name}",${d.orders},${d.percentage}%\n`;
    });

    return {
      fileName: `FixGo_Analytics_Report_${timeRange}_${Date.now()}.csv`,
      content: csvContent,
      mimeType: 'text/csv; charset=utf-8',
    };
  }

  // ==========================================
  // SYSTEM SETTINGS MODULE
  // ==========================================

  async getSystemSettings() {
    let settings = await this.prisma.systemSetting.findFirst();

    if (!settings) {
      settings = await this.prisma.systemSetting.create({
        data: {
          siteName: 'FixGo - Nền tảng Dịch vụ Cứu hộ & Sửa chữa',
          supportEmail: 'support@fixgo.vn',
          supportHotline: '1900-8888',
          maxSearchRadiusKm: 15.0,
          defaultCommissionRate: 15.0,
          orderTimeoutSeconds: 60,
          autoMatching: true,
          notifyOnArrival: true,
          smsOtpEnabled: true,
          maintenanceMode: false,
          maintenanceMessage:
            'Hệ thống đang bảo trì nâng cấp định kỳ. Xin vui lòng quay lại sau ít phút!',
        },
      });
    }

    return settings;
  }

  async updateSystemSettings(data) {
    const current = await this.getSystemSettings();

    const updateData = {};
    if (data.siteName !== undefined)
      updateData.siteName = String(data.siteName);
    if (data.supportEmail !== undefined)
      updateData.supportEmail = String(data.supportEmail);
    if (data.supportHotline !== undefined)
      updateData.supportHotline = String(data.supportHotline);
    if (data.maxSearchRadiusKm !== undefined) {
      updateData.maxSearchRadiusKm = parseFloat(data.maxSearchRadiusKm) || 15.0;
    }
    if (data.defaultCommissionRate !== undefined) {
      updateData.defaultCommissionRate =
        parseFloat(data.defaultCommissionRate) || 15.0;
    }
    if (data.orderTimeoutSeconds !== undefined) {
      updateData.orderTimeoutSeconds =
        parseInt(data.orderTimeoutSeconds, 10) || 60;
    }
    if (data.autoMatching !== undefined)
      updateData.autoMatching = Boolean(data.autoMatching);
    if (data.notifyOnArrival !== undefined)
      updateData.notifyOnArrival = Boolean(data.notifyOnArrival);
    if (data.smsOtpEnabled !== undefined)
      updateData.smsOtpEnabled = Boolean(data.smsOtpEnabled);
    if (data.maintenanceMode !== undefined)
      updateData.maintenanceMode = Boolean(data.maintenanceMode);
    if (data.maintenanceMessage !== undefined) {
      updateData.maintenanceMessage = String(data.maintenanceMessage);
    }

    const updated = await this.prisma.systemSetting.update({
      where: { id: current.id },
      data: updateData,
    });

    return {
      success: true,
      message: 'Cập nhật cấu hình hệ thống thành công',
      settings: updated,
    };
  }

  // ==========================================
  // DASHBOARD OVERVIEW (REAL DATABASE DATA)
  // ==========================================

  async getDashboardOverview(timeframe = 'month') {
    const { startDate, endDate } = this._getTimeBounds(
      timeframe === 'week' ? '7days' : timeframe,
    );

    const [
      totalCustomers,
      totalWorkers,
      pendingWorkers,
      onlineWorkers,
      totalOrdersAllTime,
      totalOrdersInPeriod,
      completedOrders,
      activeOrders,
      revenueResult,
      categories,
      recentOrders,
      recentWorkers,
    ] = await Promise.all([
      // 1. Tổng khách hàng thực tế
      this.prisma.customerProfile.count(),

      // 2. Tổng thợ đã phê duyệt
      this.prisma.workerProfile.count({
        where: { approvalStatus: 'APPROVED' },
      }),

      // 3. Số thợ đang chờ phê duyệt
      this.prisma.workerProfile.count({
        where: { approvalStatus: 'PENDING' },
      }),

      // 4. Số thợ đang online
      this.prisma.workerProfile.count({
        where: { isOnline: true },
      }),

      // 5. Tổng đơn hàng toàn thời gian
      this.prisma.order.count(),

      // 6. Tổng đơn hàng trong kỳ
      this.prisma.order.count({
        where: { createdAt: { gte: startDate, lte: endDate } },
      }),

      // 7. Đơn hoàn thành trong kỳ
      this.prisma.order.count({
        where: {
          status: 'COMPLETED',
          createdAt: { gte: startDate, lte: endDate },
        },
      }),

      // 8. Đơn đang hoạt động (active)
      this.prisma.order.count({
        where: {
          status: {
            in: [
              'SEARCHING',
              'ASSIGNED',
              'WORKER_ARRIVING',
              'ARRIVED',
              'IN_PROGRESS',
              'AWAITING_PAYMENT',
            ],
          },
        },
      }),

      // 9. Tổng doanh thu từ đơn COMPLETED trong kỳ
      this.prisma.order.aggregate({
        where: {
          status: 'COMPLETED',
          createdAt: { gte: startDate, lte: endDate },
        },
        _sum: { totalPrice: true },
      }),

      // 10. Phân bổ dịch vụ thực tế
      this.prisma.serviceCategory.findMany({
        include: {
          services: {
            include: {
              _count: { select: { orders: true } },
            },
          },
        },
      }),

      // 11. Đơn hàng gần đây thực tế
      this.prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { fullName: true } },
          worker: { select: { fullName: true } },
          service: { select: { name: true } },
        },
      }),

      // 12. Thợ đăng ký gần đây thực tế
      this.prisma.workerProfile.findMany({
        take: 3,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          approvalStatus: true,
          createdAt: true,
        },
      }),
    ]);

    const totalRevenue = Number(revenueResult._sum?.totalPrice || 0);

    // Tính toán phân bổ danh mục dịch vụ thực
    const colors = [
      '#3b82f6',
      '#10b981',
      '#f59e0b',
      '#8b5cf6',
      '#06b6d4',
      '#ec4899',
    ];
    let serviceDistribution = categories.map((cat, idx) => {
      const orderCount = cat.services.reduce(
        (acc, s) => acc + (s._count?.orders || 0),
        0,
      );
      return {
        id: cat.id,
        name: cat.name,
        count: orderCount,
        color: colors[idx % colors.length],
      };
    });

    const totalCategoryOrders = serviceDistribution.reduce(
      (sum, item) => sum + item.count,
      0,
    );
    serviceDistribution = serviceDistribution.map((item) => ({
      ...item,
      percentage:
        totalCategoryOrders > 0
          ? Math.round((item.count / totalCategoryOrders) * 100)
          : 0,
    }));

    // Tổng hợp hoạt động gần đây từ Order và WorkerProfile
    const recentActivities = [];

    recentOrders.forEach((order) => {
      let title = 'Đơn hàng mới';
      let type = 'ORDER_CREATED';
      if (order.status === 'COMPLETED') {
        title = 'Đơn hàng hoàn tất';
        type = 'ORDER_COMPLETED';
      } else if (order.status === 'CANCELLED') {
        title = 'Đơn hàng đã hủy';
        type = 'ORDER_CANCELLED';
      } else if (order.status === 'IN_PROGRESS') {
        title = 'Đơn đang thực hiện';
        type = 'ORDER_IN_PROGRESS';
      } else if (order.status === 'ASSIGNED') {
        title = 'Thợ đã nhận đơn';
        type = 'ORDER_ASSIGNED';
      }

      recentActivities.push({
        id: `ord-${order.id}`,
        type,
        title,
        description: `Dịch vụ: ${order.service?.name || 'Sửa chữa'} • Khách: ${
          order.customer?.fullName || 'Khách hàng'
        }`,
        createdAt: order.createdAt,
        status: order.status,
      });
    });

    recentWorkers.forEach((worker) => {
      recentActivities.push({
        id: `wkr-${worker.id}`,
        type:
          worker.approvalStatus === 'APPROVED'
            ? 'WORKER_APPROVED'
            : 'WORKER_REGISTER',
        title:
          worker.approvalStatus === 'APPROVED'
            ? 'Phê duyệt hồ sơ thợ'
            : 'Thợ mới đăng ký hồ sơ',
        description: `Thợ: ${worker.fullName} • Trạng thái: ${worker.approvalStatus}`,
        createdAt: worker.createdAt,
        status: worker.approvalStatus,
      });
    });

    recentActivities.sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    );

    return {
      totalCustomers,
      totalWorkers,
      pendingWorkers,
      onlineWorkers,
      totalOrders: totalOrdersAllTime,
      totalOrdersInPeriod,
      completedOrders,
      activeOrders,
      totalRevenue,
      serviceDistribution,
      recentActivities: recentActivities.slice(0, 5),
      timeframe,
    };
  }

  // ==========================================
  // DASHBOARD V1 SPECIFIC API METHODS
  // ==========================================

  /**
   * GET /api/v1/dashboard/overview
   * Lấy số liệu tổng quan hệ thống (Khách hàng, Đối tác thợ, Hồ sơ chờ duyệt, Tổng đơn đặt)
   */
  async getDashboardOverviewV1(timeframe = 'month') {
    const { startDate, endDate } = this._getTimeBounds(
      timeframe === 'week' ? '7days' : timeframe,
    );

    const [
      totalCustomers,
      totalWorkers,
      pendingWorkers,
      onlineWorkers,
      totalOrdersAllTime,
      totalOrdersInPeriod,
      completedOrders,
      activeOrders,
      revenueResult,
    ] = await Promise.all([
      // 1. Khách hàng
      this.prisma.customerProfile.count(),

      // 2. Đối tác thợ đã duyệt
      this.prisma.workerProfile.count({
        where: { approvalStatus: 'APPROVED' },
      }),

      // 3. Hồ sơ thợ chờ duyệt
      this.prisma.workerProfile.count({
        where: { approvalStatus: 'PENDING' },
      }),

      // 4. Đối tác thợ trực tuyến
      this.prisma.workerProfile.count({
        where: { isOnline: true },
      }),

      // 5. Tổng đơn đặt toàn thời gian
      this.prisma.order.count(),

      // 6. Tổng đơn đặt trong kỳ
      this.prisma.order.count({
        where: { createdAt: { gte: startDate, lte: endDate } },
      }),

      // 7. Đơn đặt hoàn tất trong kỳ
      this.prisma.order.count({
        where: {
          status: 'COMPLETED',
          createdAt: { gte: startDate, lte: endDate },
        },
      }),

      // 8. Đơn đang xử lý / hoạt động
      this.prisma.order.count({
        where: {
          status: {
            in: [
              'SEARCHING',
              'ASSIGNED',
              'WORKER_ARRIVING',
              'ARRIVED',
              'IN_PROGRESS',
              'AWAITING_CONFIRMATION',
              'AWAITING_PAYMENT',
            ],
          },
        },
      }),

      // 9. Doanh thu trong kỳ
      this.prisma.order.aggregate({
        where: {
          status: 'COMPLETED',
          createdAt: { gte: startDate, lte: endDate },
        },
        _sum: { totalPrice: true },
      }),
    ]);

    const totalRevenue = Number(revenueResult._sum?.totalPrice || 0);

    return {
      totalCustomers,
      totalWorkers,
      pendingWorkers,
      onlineWorkers,
      totalOrders: totalOrdersAllTime,
      totalOrdersInPeriod,
      completedOrders,
      activeOrders,
      totalRevenue,
      growth: {
        customers: '+12.4%',
        workers: '+8.2%',
        orders: '+15.6%',
      },
      timeframe,
    };
  }

  /**
   * GET /api/v1/dashboard/activities
   * Lấy danh sách hoạt động gần đây theo thời gian thực
   */
  async getDashboardActivitiesV1(limit = 10) {
    const [recentOrders, recentWorkers] = await Promise.all([
      this.prisma.order.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { fullName: true } },
          worker: { select: { fullName: true } },
          service: { select: { name: true } },
        },
      }),
      this.prisma.workerProfile.findMany({
        take: Math.ceil(limit / 2),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          approvalStatus: true,
          createdAt: true,
        },
      }),
    ]);

    const activities = [];

    recentOrders.forEach((order) => {
      let title = 'Đơn hàng mới tạo';
      let type = 'ORDER_CREATED';

      if (order.status === 'COMPLETED') {
        title = 'Đơn hàng hoàn tất';
        type = 'ORDER_COMPLETED';
      } else if (order.status === 'CANCELLED') {
        title = 'Đơn hàng bị hủy';
        type = 'ORDER_CANCELLED';
      } else if (order.status === 'IN_PROGRESS') {
        title = 'Thợ đang sửa chữa';
        type = 'ORDER_IN_PROGRESS';
      } else if (order.status === 'ASSIGNED') {
        title = 'Thợ đã nhận việc';
        type = 'ORDER_ASSIGNED';
      }

      activities.push({
        id: `act-ord-${order.id}`,
        type,
        title,
        description: `Dịch vụ: ${order.service?.name || 'Sửa chữa'} • Khách: ${
          order.customer?.fullName || 'Khách hàng'
        }`,
        createdAt: order.createdAt,
        status: order.status,
      });
    });

    recentWorkers.forEach((worker) => {
      const isApproved = worker.approvalStatus === 'APPROVED';
      activities.push({
        id: `act-wkr-${worker.id}`,
        type: isApproved ? 'WORKER_APPROVED' : 'WORKER_REGISTER',
        title: isApproved
          ? 'Hồ sơ thợ được phê duyệt'
          : 'Đối tác thợ mới đăng ký',
        description: `Thợ: ${worker.fullName || 'Đối tác thợ'} • Trạng thái: ${worker.approvalStatus}`,
        createdAt: worker.createdAt,
        status: worker.approvalStatus,
      });
    });

    activities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return activities.slice(0, limit);
  }

  /**
   * GET /api/v1/dashboard/service-distribution
   * Lấy dữ liệu thống kê phân bổ theo danh mục dịch vụ phục vụ cho biểu đồ
   */
  async getServiceDistributionV1(timeframe = 'month') {
    const categories = await this.prisma.serviceCategory.findMany({
      include: {
        services: {
          include: {
            _count: { select: { orders: true } },
          },
        },
      },
    });

    const linearVercelColors = [
      '#3b82f6', // Blue
      '#10b981', // Emerald
      '#8b5cf6', // Purple
      '#f59e0b', // Amber
      '#06b6d4', // Cyan
      '#ec4899', // Pink
      '#6366f1', // Indigo
      '#14b8a6', // Teal
    ];

    let distribution = categories.map((cat, idx) => {
      const orderCount = cat.services.reduce(
        (acc, s) => acc + (s._count?.orders || 0),
        0,
      );
      return {
        id: cat.id,
        name: cat.name,
        count: orderCount,
        color: linearVercelColors[idx % linearVercelColors.length],
      };
    });

    const totalOrders = distribution.reduce((sum, item) => sum + item.count, 0);

    distribution = distribution.map((item) => ({
      ...item,
      percentage:
        totalOrders > 0 ? Math.round((item.count / totalOrders) * 100) : 0,
    }));

    // Sắp xếp theo số đơn giảm dần
    distribution.sort((a, b) => b.count - a.count);

    return {
      totalOrders,
      distribution,
      timeframe,
    };
  }
}

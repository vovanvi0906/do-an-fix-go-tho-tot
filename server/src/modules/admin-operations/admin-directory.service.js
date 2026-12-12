import { BadRequestException, Dependencies, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { formatDirectoryUser, formatDirectoryWorker } from './admin-directory.helpers';

const BUSY_ORDER_STATUSES = ['MATCHED', 'WORKER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS', 'AWAITING_ACCEPTANCE', 'AWAITING_PAYMENT'];

@Injectable()
@Dependencies(PrismaService)
export class AdminDirectoryService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async getUserDetail(id) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, name: true, email: true, phone: true, role: true, status: true,
        isEmailVerified: true, createdAt: true, updatedAt: true,
        customerProfile: { select: { id: true, fullName: true, avatarUrl: true } },
        workerProfile: {
          select: {
            id: true, fullName: true, avatarUrl: true, approvalStatus: true, approvalRejectionReason: true,
            isOnline: true, ratingAvg: true, totalReviews: true, skills: true, bio: true,
            workerWallet: { select: { id: true, balance: true, updatedAt: true } },
          },
        },
        customerOrders: {
          take: 20, orderBy: { createdAt: 'desc' },
          select: {
            id: true, status: true, estimatedPrice: true, finalPrice: true, totalPrice: true, createdAt: true,
            service: { select: { name: true } }, worker: { select: { id: true, fullName: true } },
            payment: { select: { id: true, method: true, status: true, amount: true, paidAt: true } },
          },
        },
        supportTickets: {
          take: 15, orderBy: { createdAt: 'desc' },
          select: { id: true, ticketCode: true, category: true, subject: true, status: true, createdAt: true },
        },
        feedbacks: {
          take: 10, orderBy: { createdAt: 'desc' },
          select: { id: true, feedbackCode: true, category: true, title: true, status: true, createdAt: true },
        },
      },
    });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng.');
    return formatDirectoryUser(user);
  }

  async setUserStatus(adminUser, id, status) {
    if (!['ACTIVE', 'BLOCKED'].includes(status)) throw new BadRequestException('Trạng thái tài khoản chỉ chấp nhận ACTIVE hoặc BLOCKED.');
    if (adminUser.id === id && status === 'BLOCKED') throw new BadRequestException('Không thể tự khóa tài khoản đang đăng nhập.');
    const user = await this.prisma.user.findUnique({ where: { id }, include: { workerProfile: { select: { id: true } } } });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng.');
    if (user.role === 'ADMIN' && status === 'BLOCKED') throw new BadRequestException('Không thể khóa tài khoản Quản trị viên.');

    return this.prisma.$transaction(async (tx) => {
      if (status === 'BLOCKED' && user.workerProfile) {
        await tx.workerProfile.update({ where: { id: user.workerProfile.id }, data: { isOnline: false } });
      }
      return tx.user.update({
        where: { id }, data: { status },
        select: { id: true, status: true, role: true, name: true, updatedAt: true },
      });
    });
  }

  async getWorkerDetail(id) {
    const worker = await this.prisma.workerProfile.findFirst({
      where: { OR: [{ id }, { userId: id }] },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, status: true, createdAt: true } },
        workerServices: { include: { service: { include: { category: true, target: true } } } },
        workerWallet: { include: { transactions: { orderBy: { createdAt: 'desc' }, take: 15 } } },
        bankAccounts: {
          where: { isActive: true },
          include: { currentVersion: { select: { id: true, bankName: true, bankCode: true, lastFour: true, holderName: true, status: true } } },
        },
      },
    });
    if (!worker) throw new NotFoundException('Không tìm thấy hồ sơ thợ.');

    const [orderStats, activeOrders, paidPayments, recentOrders] = await Promise.all([
      this.prisma.order.groupBy({ by: ['status'], where: { workerId: worker.id }, _count: { _all: true } }),
      this.prisma.order.findMany({ where: { workerId: worker.id, status: { in: BUSY_ORDER_STATUSES } }, select: { id: true, status: true, service: { select: { name: true } }, createdAt: true } }),
      this.prisma.payment.aggregate({ where: { status: 'PAID', order: { workerId: worker.id, status: 'COMPLETED' } }, _sum: { amount: true, commissionAmount: true, workerPayoutAmount: true } }),
      this.prisma.order.findMany({ where: { workerId: worker.id }, take: 10, orderBy: { createdAt: 'desc' }, select: { id: true, status: true, estimatedPrice: true, finalPrice: true, createdAt: true, service: { select: { name: true } } } }),
    ]);
    return formatDirectoryWorker(worker, { orderStats, activeOrders, paidPayments, recentOrders });
  }
}

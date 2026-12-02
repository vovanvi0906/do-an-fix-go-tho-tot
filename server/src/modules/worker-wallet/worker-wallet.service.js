// sizefile-exception: Existing transactional wallet service; edits add realtime socket notifications and request cancellation.
import {
  Injectable,
  Dependencies,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { BankAccountCrypto } from '../bank-accounts/bank-account.crypto';
import { OrdersGateway } from '../orders/orders.gateway';
import { AdminGateway } from '../admin/admin.gateway';
import {
  requireBankWorker,
  requireBankAdmin,
} from '../bank-accounts/bank-account.access';
import { validateInput } from '../support/domain/validate-input';
import {
  WalletRequestDto,
  ReviewWalletDto,
  WalletAdjustmentDto,
  PlatformBankDto,
  PlatformBankStatusDto,
  WalletPolicyDto,
} from './dto/wallet.dto';
import {
  walletFor,
  postLedger,
  getMinimumBalance,
  WALLET_ACTIVE_ORDERS,
} from './wallet.domain';
const requestInclude = {
  platformBankAccount: true,
  bankAccountVersion: {
    select: {
      id: true,
      bankName: true,
      bankCode: true,
      holderName: true,
      lastFour: true,
      status: true,
    },
  },
};
const hash = (value) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');
const pageOf = (query) =>
  Math.max(1, Math.min(100000, Number.parseInt(query?.page, 10) || 1));

@Injectable()
@Dependencies(PrismaService, BankAccountCrypto, OrdersGateway, AdminGateway)
export class WorkerWalletService {
  constructor(db, protection, ordersGateway = null, adminGateway = null) {
    this.db = db;
    this.protection = protection;
    this.ordersGateway = ordersGateway;
    this.adminGateway = adminGateway;
  }

  _emitWalletSync(workerId, reason, extra = {}) {
    try {
      if (workerId) {
        this.ordersGateway?.emitWalletUpdated?.(workerId, { reason, ...extra });
      }
      this.adminGateway?.emitDashboardRefresh?.(reason, { workerId, ...extra });
    } catch (_) {}
  }

  _emitAdminWalletEvent(event, payload) {
    try {
      this.adminGateway?.server?.emit?.(event, payload);
      this.adminGateway?.server?.to?.('admin_room')?.emit?.(event, payload);
    } catch (_) {}
  }
  async workerTx(userId, action) {
    return this.db.$transaction(async (tx) => {
      const worker = await requireBankWorker(tx, userId, true);
      return action(tx, worker);
    });
  }
  async summary(userId, query) {
    return this.workerTx(userId, async (tx, worker) => {
      const wallet = await walletFor(tx, worker.id);
      const page = pageOf(query);
      const [transactions, total, requests, accounts, payoutAccounts, busy] =
        await Promise.all([
          tx.walletTransaction.findMany({
            where: { walletId: wallet.id },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            skip: (page - 1) * 20,
            take: 20,
          }),
          tx.walletTransaction.count({ where: { walletId: wallet.id } }),
          tx.workerWalletRequest.findMany({
            where: { workerId: worker.id },
            include: requestInclude,
            orderBy: { createdAt: 'desc' },
            take: 30,
          }),
          tx.platformBankAccount.findMany({
            where: { isActive: true },
            orderBy: { createdAt: 'desc' },
          }),
          tx.workerBankAccount.findMany({
            where: {
              workerId: worker.id,
              isActive: true,
              currentVersion: { status: 'VERIFIED' },
            },
            select: {
              id: true,
              currentVersion: {
                select: {
                  id: true,
                  bankName: true,
                  holderName: true,
                  lastFour: true,
                },
              },
            },
          }),
          tx.order.count({
            where: {
              workerId: worker.id,
              status: { in: WALLET_ACTIVE_ORDERS },
            },
          }),
        ]);
      const balance = Number(wallet.balance);
      const minimumBalance = await getMinimumBalance(tx);
      return {
        workerId: worker.id,
        balance,
        minimumBalance,
        canAcceptOrders: balance > minimumBalance,
        withdrawable: busy ? 0 : Math.max(0, balance - minimumBalance),
        hasActiveOrder: busy > 0,
        transactions,
        pagination: { page, total, totalPages: Math.ceil(total / 20) },
        requests,
        accounts,
        payoutAccounts,
      };
    });
  }
  async createRequest(userId, body) {
    const dto = validateInput(WalletRequestDto, body);
    const requestHash = hash(dto);
    const outcome = await this.workerTx(userId, async (tx, worker) => {
      const existing = await tx.workerWalletRequest.findUnique({
        where: {
          workerId_clientRequestId: {
            workerId: worker.id,
            clientRequestId: dto.clientRequestId,
          },
        },
        include: requestInclude,
      });
      if (existing) {
        if (existing.requestHash !== requestHash)
          throw new ConflictException('Mã yêu cầu đã dùng cho nội dung khác.');
        return { request: existing, created: false };
      }
      const id = randomUUID();
      const data = {
        id,
        workerId: worker.id,
        kind: dto.kind,
        amount: dto.amount,
        clientRequestId: dto.clientRequestId,
        requestHash,
        note: dto.note,
        transferCode: `FG${id.replace(/-/g, '').slice(0, 20).toUpperCase()}`,
      };
      if (dto.kind === 'DEPOSIT') {
        if (!dto.platformBankAccountId || dto.bankAccountVersionId)
          throw new BadRequestException('Chọn tài khoản FixGo nhận tiền nạp.');
        const bank = await tx.platformBankAccount.findFirst({
          where: { id: dto.platformBankAccountId, isActive: true },
        });
        if (!bank)
          throw new BadRequestException(
            'Tài khoản nhận tiền không còn hoạt động.',
          );
        data.platformBankAccountId = bank.id;
      } else {
        if (!dto.bankAccountVersionId || dto.platformBankAccountId)
          throw new BadRequestException(
            'Chọn tài khoản ngân hàng đã xác minh của bạn.',
          );
        const bank = await tx.workerBankAccountVersion.findFirst({
          where: {
            id: dto.bankAccountVersionId,
            status: 'VERIFIED',
            bankAccount: {
              workerId: worker.id,
              isActive: true,
              currentVersionId: dto.bankAccountVersionId,
            },
          },
        });
        if (!bank)
          throw new BadRequestException(
            'Tài khoản rút tiền chưa được xác minh hoặc đã thay đổi.',
          );
        if (
          await tx.order.count({
            where: {
              workerId: worker.id,
              status: { in: WALLET_ACTIVE_ORDERS },
            },
          })
        )
          throw new BadRequestException(
            'Hoàn tất các đơn đang xử lý trước khi rút tiền.',
          );
        const wallet = await walletFor(tx, worker.id);
        const minimum = await getMinimumBalance(tx);
        if (Number(wallet.balance) - dto.amount < minimum)
          throw new BadRequestException(
            `Sau khi rút, ví phải còn ít nhất ${minimum.toLocaleString('vi-VN')}đ.`,
          );
        data.bankAccountVersionId = bank.id;
        await postLedger(
          tx,
          worker.id,
          -dto.amount,
          'WITHDRAW',
          `withdraw:${id}`,
          userId,
          'Giữ tiền cho yêu cầu rút ví',
        );
      }
      const created = await tx.workerWalletRequest.create({ data, include: requestInclude });
      return { request: created, created: true };
    });
    if (outcome.created) {
      this._emitWalletSync(outcome.request.workerId, 'wallet_request_created', {
        requestId: outcome.request.id,
        kind: outcome.request.kind,
      });
      this._emitAdminWalletEvent('wallet:request_created', {
        id: outcome.request.id,
        workerId: outcome.request.workerId,
        kind: outcome.request.kind,
        amount: outcome.request.amount,
      });
    }
    return outcome.request;
  }

  async cancelRequest(userId, id) {
    const outcome = await this.workerTx(userId, async (tx, worker) => {
      await tx.$queryRaw`SELECT id FROM worker_profiles WHERE id = ${worker.id} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM worker_wallet_requests WHERE id = ${id} FOR UPDATE`;
      const existing = await tx.workerWalletRequest.findUnique({
        where: { id },
        include: requestInclude,
      });
      if (!existing || existing.workerId !== worker.id) {
        throw new NotFoundException('Không tìm thấy yêu cầu ví.');
      }
      if (existing.status === 'CANCELLED') {
        return { request: existing, cancelled: false };
      }
      if (existing.status !== 'PENDING') {
        throw new ConflictException('Chỉ hủy được yêu cầu đang chờ đối soát.');
      }
      if (existing.kind === 'WITHDRAW') {
        await postLedger(
          tx,
          worker.id,
          Number(existing.amount),
          'WITHDRAW_REFUND',
          `withdraw-cancel:${id}`,
          userId,
          'Thợ hủy yêu cầu rút ví · Hoàn tiền giữ',
        );
      }
      const updated = await tx.workerWalletRequest.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          reviewNote: 'Thợ tự hủy yêu cầu',
          reviewedAt: new Date(),
        },
        include: requestInclude,
      });
      return { request: updated, cancelled: true };
    });
    if (outcome.cancelled) {
      this._emitWalletSync(outcome.request.workerId, 'wallet_request_cancelled', {
        requestId: id,
        kind: outcome.request.kind,
      });
      this._emitAdminWalletEvent('wallet:request_updated', {
        id,
        workerId: outcome.request.workerId,
        status: 'CANCELLED',
      });
    }
    return outcome.request;
  }

  async adminOverview(userId, query) {
    await requireBankAdmin(this.db, userId);
    const page = pageOf(query);
    const status = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].includes(query?.status)
      ? query.status
      : 'PENDING';
    const [accounts, requests, total] = await Promise.all([
      this.db.platformBankAccount.findMany({ orderBy: { createdAt: 'desc' } }),
      this.db.workerWalletRequest.findMany({
        where: { status },
        include: {
          ...requestInclude,
          worker: {
            select: {
              id: true,
              fullName: true,
              user: { select: { name: true, phone: true } },
              workerWallet: true,
            },
          },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * 20,
        take: 20,
      }),
      this.db.workerWalletRequest.count({ where: { status } }),
    ]);
    return {
      walletPolicy: { minimumBalance: await getMinimumBalance(this.db) },
      accounts,
      requests,
      pagination: { page, total, totalPages: Math.ceil(total / 20) },
    };
  }

  async updatePolicy(userId, body) {
    await requireBankAdmin(this.db, userId);
    const dto = validateInput(WalletPolicyDto, body);
    const result = await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('fixgo-wallet-policy'))::text`;
      const current = await tx.systemSetting.findFirst({
        orderBy: { createdAt: 'asc' },
      });
      const data = {
        workerMinimumBalance: dto.minimumBalance,
        walletPolicyUpdatedBy: userId,
        walletPolicyUpdatedAt: new Date(),
      };
      const saved = current
        ? await tx.systemSetting.update({ where: { id: current.id }, data })
        : await tx.systemSetting.create({ data });

      let affectedWorkers = [];
      if (tx.workerProfile?.findMany && tx.workerProfile?.updateMany) {
        affectedWorkers = await tx.workerProfile.findMany({
          where: {
            isOnline: true,
            OR: [
              { workerWallet: { is: null } },
              { workerWallet: { balance: { lte: saved.workerMinimumBalance } } },
            ],
          },
          select: { id: true, userId: true, approvalStatus: true, currentLat: true, currentLng: true },
        });
        if (affectedWorkers.length > 0) {
          await tx.workerProfile.updateMany({
            where: { id: { in: affectedWorkers.map((w) => w.id) } },
            data: { isOnline: false },
          });
        }
      }
      return {
        policy: {
          minimumBalance: saved.workerMinimumBalance,
          updatedBy: saved.walletPolicyUpdatedBy,
          updatedAt: saved.walletPolicyUpdatedAt,
        },
        affectedWorkers,
      };
    });

    try {
      this.ordersGateway?.emitWalletPolicyUpdated?.(result.policy);
      for (const w of result.affectedWorkers) {
        this.adminGateway?.emitWorkerStatusChanged?.({
          id: w.id, workerId: w.id, userId: w.userId, isOnline: false, approvalStatus: w.approvalStatus,
        });
        this.ordersGateway?.emitNearbyWorkersChanged?.({
          workerId: w.id, userId: w.userId, isOnline: false, lat: w.currentLat ?? null, lng: w.currentLng ?? null,
        });
        this.ordersGateway?.emitWalletUpdated?.(w.id, {
          reason: 'policy_forced_offline',
          minimumBalance: result.policy.minimumBalance,
        });
      }
      this.adminGateway?.emitDashboardRefresh?.('wallet_policy_updated', result.policy);
    } catch (_) {}

    return result.policy;
  }
  async adminWorkers(userId, query) {
    await requireBankAdmin(this.db, userId);
    const search = String(query?.search || '')
      .trim()
      .slice(0, 100);
    return this.db.workerProfile.findMany({
      where: search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { user: { name: { contains: search, mode: 'insensitive' } } },
              { user: { phone: { contains: search } } },
            ],
          }
        : {},
      select: {
        id: true,
        fullName: true,
        user: { select: { name: true, phone: true } },
        workerWallet: { select: { balance: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }
  async adminWorker(userId, id, query) {
    await requireBankAdmin(this.db, userId);
    const worker = await this.db.workerProfile.findUnique({
      where: { id },
      select: {
        id: true,
        fullName: true,
        user: { select: { name: true, phone: true } },
        workerWallet: true,
      },
    });
    if (!worker) throw new NotFoundException('Không tìm thấy thợ.');
    const page = pageOf(query);
    const where = { workerWallet: { workerId: id } };
    const [transactions, total] = await Promise.all([
      this.db.walletTransaction.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * 20,
        take: 20,
      }),
      this.db.walletTransaction.count({ where }),
    ]);
    return {
      worker,
      transactions,
      pagination: { page, total, totalPages: Math.ceil(total / 20) },
    };
  }
  async addAccount(userId, body) {
    await requireBankAdmin(this.db, userId);
    const dto = validateInput(PlatformBankDto, body);
    const bank = await this.db.bank.findFirst({
      where: {
        code: { equals: dto.bankCode, mode: 'insensitive' },
        isActive: true,
      },
    });
    if (!bank)
      throw new BadRequestException(
        'Ngân hàng không có trong danh mục đang hoạt động. Vui lòng chọn lại.',
      );
    if (
      bank.accountLengths.length &&
      !bank.accountLengths.includes(dto.accountNumber.length)
    )
      throw new BadRequestException(
        'Độ dài số tài khoản không đúng với quy định của ngân hàng đã chọn.',
      );
    try {
      const created = await this.db.platformBankAccount.create({
        data: {
          ...dto,
          bankCode: bank.code.toUpperCase(),
          holderName: dto.holderName.trim().toUpperCase(),
          bankName: bank.name,
          createdBy: userId,
        },
      });
      this.ordersGateway?.emitWalletAccountsUpdated?.({ accountId: created.id });
      return created;
    } catch (error) {
      if (error.code === 'P2002')
        throw new ConflictException('Tài khoản nhận tiền này đã tồn tại.');
      throw error;
    }
  }
  async setAccount(userId, id, body) {
    await requireBankAdmin(this.db, userId);
    const dto = validateInput(PlatformBankStatusDto, body);
    const updated = await this.db.platformBankAccount.update({
      where: { id },
      data: { isActive: dto.isActive, updatedBy: userId },
    });
    this.ordersGateway?.emitWalletAccountsUpdated?.({ accountId: updated.id, isActive: updated.isActive });
    return updated;
  }
  async review(userId, id, body) {
    await requireBankAdmin(this.db, userId);
    const dto = validateInput(ReviewWalletDto, body);
    try {
      const reviewed = await this.db.$transaction(async (tx) => {
        const initial = await tx.workerWalletRequest.findUnique({
          where: { id },
        });
        if (!initial) throw new NotFoundException('Không tìm thấy yêu cầu ví.');
        await tx.$queryRaw`SELECT id FROM worker_profiles WHERE id = ${initial.workerId} FOR UPDATE`;
        await tx.$queryRaw`SELECT id FROM worker_wallet_requests WHERE id = ${id} FOR UPDATE`;
        const req = await tx.workerWalletRequest.findUnique({
          where: { id },
          include: { bankAccountVersion: { include: { bankAccount: true } } },
        });
        if (req.status !== 'PENDING') {
          if (
            req.status === dto.status &&
            req.bankTransferRef === (dto.bankTransferRef?.trim() || null) &&
            req.reviewNote === dto.note
          )
            return { req, changed: false };
          throw new ConflictException('Yêu cầu đã được xử lý.');
        }
        if (req.kind === 'DEPOSIT' && dto.status === 'APPROVED')
          await postLedger(
            tx,
            req.workerId,
            Number(req.amount),
            'DEPOSIT',
            `deposit:${id}`,
            userId,
            dto.note,
          );
        if (req.kind === 'WITHDRAW' && dto.status === 'REJECTED')
          await postLedger(
            tx,
            req.workerId,
            Number(req.amount),
            'WITHDRAW_REFUND',
            `withdraw-refund:${id}`,
            userId,
            dto.note,
          );
        if (req.kind === 'WITHDRAW' && dto.status === 'APPROVED') {
          const bank = req.bankAccountVersion;
          if (
            !bank ||
            bank.status !== 'VERIFIED' ||
            !bank.bankAccount.isActive ||
            bank.bankAccount.currentVersionId !== bank.id
          )
            throw new BadRequestException(
              'Ngân hàng nhận tiền đã thay đổi; hãy từ chối để hoàn tiền và tạo yêu cầu mới.',
            );
        }
        const saved = await tx.workerWalletRequest.update({
          where: { id },
          data: {
            status: dto.status,
            reviewedBy: userId,
            reviewNote: dto.note,
            bankTransferRef:
              dto.status === 'APPROVED'
                ? dto.bankTransferRef?.trim() || null
                : null,
            reviewedAt: new Date(),
          },
        });
        return { req: saved, changed: true };
      });
      if (reviewed.changed) {
        this._emitWalletSync(reviewed.req.workerId, 'wallet_request_reviewed', {
          requestId: reviewed.req.id,
          kind: reviewed.req.kind,
          status: reviewed.req.status,
        });
        this._emitAdminWalletEvent('wallet:request_updated', {
          id: reviewed.req.id,
          workerId: reviewed.req.workerId,
          status: reviewed.req.status,
        });
      }
      return reviewed.req;
    } catch (error) {
      if (error.code === 'P2002')
        throw new ConflictException('Mã giao dịch ngân hàng đã được ghi nhận.');
      throw error;
    }
  }
  async revealWithdrawal(userId, id) {
    await requireBankAdmin(this.db, userId);
    const request = await this.db.workerWalletRequest.findUnique({
      where: { id },
      include: { bankAccountVersion: true },
    });
    if (!request || request.kind !== 'WITHDRAW' || request.status !== 'PENDING')
      throw new BadRequestException(
        'Chỉ xem tài khoản cho yêu cầu rút đang chờ.',
      );
    const bank = request.bankAccountVersion;
    await this.db.bankAccountAudit.create({
      data: {
        actorId: userId,
        versionId: bank.id,
        action: 'WALLET_PAYOUT_REVEAL',
        reason: `Đối soát rút ví ${id}`,
      },
    });
    return {
      bankName: bank.bankName,
      bankCode: bank.bankCode,
      holderName: bank.holderName,
      accountNumber: this.protection.decrypt(
        bank.encryptedAccountNumber,
        request.workerId,
      ),
    };
  }
  async adjust(userId, body) {
    await requireBankAdmin(this.db, userId);
    const dto = validateInput(WalletAdjustmentDto, body);
    const outcome = await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM worker_profiles WHERE id = ${dto.workerId} FOR UPDATE`;
      const worker = await tx.workerProfile.findUnique({
        where: { id: dto.workerId },
      });
      if (!worker) throw new NotFoundException('Không tìm thấy thợ.');
      const delta = dto.kind === 'BONUS' ? dto.amount : -dto.amount;
      const key = `admin-adjust:${userId}:${dto.clientRequestId}`;
      const existing = await tx.walletTransaction.findUnique({
        where: { idempotencyKey: key },
        include: { workerWallet: true },
      });
      if (existing) {
        if (
          existing.workerWallet.workerId !== dto.workerId ||
          Number(existing.amount) !== delta ||
          existing.note !== dto.note ||
          existing.type !== dto.kind
        )
          throw new ConflictException(
            'Mã điều chỉnh đã dùng cho nội dung khác.',
          );
        return { entry: existing, created: false };
      }
      if (
        dto.kind === 'FEE' &&
        (await tx.order.count({
          where: {
            workerId: dto.workerId,
            status: { in: WALLET_ACTIVE_ORDERS },
          },
        }))
      )
        throw new BadRequestException(
          'Chưa thể thu phí thủ công khi thợ còn đơn đang xử lý.',
        );
      const entry = await postLedger(
        tx,
        dto.workerId,
        delta,
        dto.kind,
        key,
        userId,
        dto.note,
      );
      return { entry, created: true };
    });
    if (outcome.created) {
      this._emitWalletSync(dto.workerId, 'wallet_adjusted', {
        kind: dto.kind,
        amount: dto.amount,
      });
    }
    return outcome.entry;
  }
}

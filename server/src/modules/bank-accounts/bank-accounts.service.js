import { bankDisplayMetadata } from './seed-vietnam-banks';
import {
  Injectable,
  Dependencies,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { BankAccountCrypto } from './bank-account.crypto';
import { BankAccountOtpService } from './bank-account-otp.service';
import { BankAccountNotifier } from './bank-account.notifier';
import {
  BankAccountInputDto,
  SubmitBankAccountDto,
  ReviewBankAccountDto,
  BankDto,
  BankAccountActionDto,
  SubmitBankAccountActionDto,
} from './dto/bank-account.dto';
import {
  validateBankDto,
  normalizedHolder,
  maskedAccount,
} from './bank-account.validation';
import { requireBankWorker, requireBankAdmin } from './bank-account.access';
import { bankAccountPolicy, safeBankNote } from './bank-account.policy';
const versions = { currentVersion: true, latestVersion: true };
const eventActions = [
  'SUBMITTED',
  'VERIFIED',
  'REJECTED',
  'DEFAULT_CHANGED',
  'DEACTIVATED',
];
export function publicBankVersion(row) {
  if (!row) return null;
  return {
    id: row.id,
    accountId: row.bankAccountId,
    version: row.version,
    bankId: row.bankId,
    bankCode: row.bankCode,
    bankName: row.bankName,
    maskedAccountNumber: maskedAccount(row.lastFour),
    holderName: normalizedHolder(row.holderName),
    workerNameAtSubmission: row.workerNameAtSubmission,
    status: row.status,
    verificationMethod: row.verificationMethod,
    rejectionReason: row.rejectionReason,
    reviewedAt: row.reviewedAt,
    evidenceId: row.evidence?.id || null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
export function publicBankAccount(row) {
  return {
    id: row.id,
    revision: row.revision,
    isActive: row.isActive,
    isDefault: row.isDefault,
    deactivatedAt: row.deactivatedAt,
    current: publicBankVersion(row.currentVersion),
    latest: publicBankVersion(row.latestVersion),
    updatedAt: row.updatedAt,
  };
}
@Injectable()
@Dependencies(
  PrismaService,
  BankAccountCrypto,
  BankAccountOtpService,
  BankAccountNotifier,
)
export class BankAccountsService {
  constructor(db, protection, otp, notifier) {
    Object.assign(this, { db, protection, otp, notifier });
  }
  worker(db, id, lock = false) {
    return requireBankWorker(db, id, lock);
  }
  admin(id, db = this.db) {
    return requireBankAdmin(db, id);
  }
  phone(worker) {
    let phone = String(worker.user.phone || '').replace(/\D/g, '');
    if (phone.startsWith('84')) phone = `0${phone.slice(2)}`;
    if (!/^0[35789]\d{8}$/.test(phone))
      throw new BadRequestException(
        'Cần số điện thoại hợp lệ trong hồ sơ để xác thực thao tác FixGo.',
      );
    return phone;
  }
  input(raw, submit = false) {
    const value = validateBankDto(
      submit ? SubmitBankAccountDto : BankAccountInputDto,
      raw,
    );
    if (submit && value.defaultRequested && !value.challengeId)
      throw new BadRequestException(
        'Lưu thông tin chưa xác minh không tự đặt tài khoản nhận tiền mặc định.',
      );
    const holderName = normalizedHolder(value.holderName);
    if (!/^[A-Z]+(?: [A-Z]+)*$/.test(holderName))
      throw new BadRequestException(
        'Tên chủ tài khoản phải là chữ hoa không dấu, chỉ gồm A–Z và khoảng trắng.',
      );
    return {
      ...value,
      holderName,
      defaultRequested: value.defaultRequested === true,
    };
  }
  hash(input) {
    return this.protection.fingerprint({
      purpose: 'bank-account-change',
      accountId: input.accountId || null,
      bankId: input.bankId,
      accountNumber: input.accountNumber,
      holderName: normalizedHolder(input.holderName),
      evidenceId: input.evidenceId,
      defaultRequested: input.defaultRequested,
      expectedRevision: input.expectedRevision,
    });
  }
  identity(bankId, number) {
    return this.protection.fingerprint([
      'bank-account-identity',
      bankId,
      number,
    ]);
  }
  async owned(db, worker, id) {
    const account = await db.workerBankAccount.findFirst({
      where: { id, workerId: worker.id },
      include: versions,
    });
    if (!account)
      throw new NotFoundException(
        'Không tìm thấy tài khoản ngân hàng của bạn.',
      );
    return account;
  }
  async checkInput(db, worker, input) {
    const bank = await db.bank.findUnique({ where: { id: input.bankId } });
    if (!bank?.isActive)
      throw new BadRequestException('Ngân hàng không còn khả dụng.');
    if (
      bank.accountLengths.length &&
      !bank.accountLengths.includes(input.accountNumber.length)
    )
      throw new BadRequestException(
        `Số tài khoản cần có ${bank.accountLengths.join(', ')} chữ số theo quy tắc ngân hàng.`,
      );
    if (input.evidenceId) {
      const evidence = await db.bankAccountEvidence.findFirst({
        where: {
          id: input.evidenceId,
          workerId: worker.id,
          versionId: null,
          expiresAt: { gt: new Date() },
        },
      });
      if (!evidence)
        throw new BadRequestException(
          'Cần tải bằng chứng sở hữu mới và còn hiệu lực của chính bạn.',
        );
    }
    return bank;
  }
  async summary(db, worker) {
    const accounts = await db.workerBankAccount.findMany({
      where: { workerId: worker.id },
      include: versions,
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
    return {
      profileFullName: worker.fullName || '',
      maskedPhone: worker.user.phone
        ? `•••• ${worker.user.phone.slice(-4)}`
        : null,
      maxAccounts: bankAccountPolicy().maxActive,
      payoutSupported: false,
      accounts: accounts.map(publicBankAccount),
    };
  }
  async getMine(userId) {
    return this.summary(this.db, await this.worker(this.db, userId));
  }
  async getAccount(userId, id) {
    const worker = await this.worker(this.db, userId),
      row = await this.owned(this.db, worker, id);
    const history = await this.db.workerBankAccountVersion.findMany({
      where: { bankAccountId: id },
      include: { evidence: { select: { id: true } } },
      orderBy: { version: 'desc' },
      take: 20,
    });
    return {
      ...publicBankAccount(row),
      history: history.map(publicBankVersion),
    };
  }
  async listBanks() {
    const rows = await this.db.bank.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, code: true, name: true, accountLengths: true },
    });
    return rows
      .map(bankDisplayMetadata)
      .sort((a, b) => a.shortName.localeCompare(b.shortName, 'vi'));
  }
  async eligibility(db, worker, input) {
    if (input.accountId) {
      const account = await this.owned(db, worker, input.accountId);
      if (!account.isActive)
        throw new ConflictException('Tài khoản đã ngừng sử dụng.');
      if (account.revision !== input.expectedRevision)
        throw new ConflictException(
          'Thông tin đã thay đổi. Tải lại và xác thực lại.',
        );
      return account;
    }
    if (input.expectedRevision !== 0)
      throw new ConflictException('Yêu cầu thêm tài khoản không hợp lệ.');
    if (
      (await db.workerBankAccount.count({
        where: { workerId: worker.id, isActive: true },
      })) >= bankAccountPolicy().maxActive
    )
      throw new ConflictException('Đã đạt giới hạn tài khoản đang sử dụng.');
    return null;
  }
  async duplicate(db, worker, input) {
    const rows = await db.workerBankAccount.findMany({
      where: { workerId: worker.id, isActive: true },
      include: versions,
    });
    const fingerprint = this.identity(input.bankId, input.accountNumber);
    for (const row of rows)
      for (const version of [row.currentVersion, row.latestVersion].filter(
        Boolean,
      )) {
        if (
          row.id !== input.accountId &&
          this.identity(
            version.bankId,
            this.protection.decrypt(version.encryptedAccountNumber, worker.id),
          ) === fingerprint
        )
          throw new ConflictException(
            'Tài khoản ngân hàng này đã có trong hồ sơ của bạn.',
          );
      }
    return fingerprint;
  }
  async reserveIdentities(tx, worker, accountId, current, latest) {
    const values = new Set(
      [current, latest]
        .filter(Boolean)
        .map((version) =>
          this.identity(
            version.bankId,
            this.protection.decrypt(version.encryptedAccountNumber, worker.id),
          ),
        ),
    );
    await tx.bankAccountIdentity.deleteMany({
      where: { bankAccountId: accountId },
    });
    for (const fingerprint of values)
      await tx.bankAccountIdentity.create({
        data: { workerId: worker.id, bankAccountId: accountId, fingerprint },
      });
  }
  async clearDefault(tx, worker, exceptId, actorId) {
    const previous = await tx.workerBankAccount.findMany({
      where: { workerId: worker.id, isDefault: true, id: { not: exceptId } },
      include: versions,
    });
    for (const row of previous)
      await this.audit(
        tx,
        worker,
        row.currentVersion,
        actorId,
        'DEFAULT_CLEARED',
        { previousStatus: 'DEFAULT', newStatus: 'VERIFIED' },
      );
    await tx.workerBankAccount.updateMany({
      where: { workerId: worker.id, isDefault: true, id: { not: exceptId } },
      data: { isDefault: false, revision: { increment: 1 } },
    });
  }
  async sendOtp(userId, raw) {
    const input = this.input(raw),
      worker = await this.worker(this.db, userId);
    await this.checkInput(this.db, worker, input);
    await this.eligibility(this.db, worker, input);
    await this.duplicate(this.db, worker, input);
    return this.otp.send(userId, this.phone(worker), this.hash(input));
  }
  async audit(tx, worker, version, actorId, action, extra = {}) {
    const audit = await tx.bankAccountAudit.create({
      data: {
        versionId: version.id,
        actorId,
        action,
        newStatus: version.status,
        ...extra,
      },
    });
    return {
      eventId: audit.id,
      accountId: version.bankAccountId,
      versionId: version.id,
      type: action,
      lastFour: version.lastFour,
      at: audit.createdAt,
    };
  }
  async submit(userId, raw) {
    const input = this.input(raw, true),
      requestHash = this.hash(input);
    const result = await this.db.$transaction(
      async (tx) => {
        const worker = await this.worker(tx, userId, true);
        const existing = await tx.workerBankAccountVersion.findUnique({
          where: { clientRequestId: input.clientRequestId },
          include: { bankAccount: true },
        });
        if (existing) {
          if (
            existing.bankAccount.workerId !== worker.id ||
            existing.requestHash !== requestHash
          )
            throw new ConflictException('Mã yêu cầu đã được sử dụng.');
          return { data: await this.summary(tx, worker), events: [] };
        }
        await tx.$queryRaw`SELECT id FROM banks WHERE id = ${input.bankId} FOR UPDATE`;
        const bank = await this.checkInput(tx, worker, input);
        const previous = await this.eligibility(tx, worker, input);
        const fingerprint = await this.duplicate(tx, worker, input);
        if (input.challengeId || input.code) {
          if (!input.challengeId || !input.code)
            throw new BadRequestException('Thông tin OTP không đầy đủ.');
          await this.otp.claim(input, userId, this.phone(worker), requestHash);
        }
        const account =
          previous ||
          (await tx.workerBankAccount.create({
            data: { workerId: worker.id },
          }));
        const reservation = await tx.bankAccountIdentity.findUnique({
          where: { workerId_fingerprint: { workerId: worker.id, fingerprint } },
        });
        if (reservation && reservation.bankAccountId !== account.id)
          throw new ConflictException('Tài khoản đã được đăng ký.');
        if (!reservation)
          await tx.bankAccountIdentity.create({
            data: {
              workerId: worker.id,
              fingerprint,
              bankAccountId: account.id,
            },
          });
        if (previous?.latestVersion?.status === 'PENDING') {
          await tx.workerBankAccountVersion.update({
            where: { id: previous.latestVersionId },
            data: { status: 'SUPERSEDED' },
          });
          await this.audit(
            tx,
            worker,
            previous.latestVersion,
            userId,
            'SUPERSEDED',
            {
              previousStatus: 'PENDING',
              newStatus: 'SUPERSEDED',
              correlationId: input.clientRequestId,
            },
          );
        }
        const next = await tx.workerBankAccountVersion.create({
          data: {
            bankAccountId: account.id,
            version: account.lastVersion + 1,
            bankId: bank.id,
            bankCode: bank.code,
            bankName: bank.name,
            encryptedAccountNumber: this.protection.encrypt(
              input.accountNumber,
              worker.id,
            ),
            lastFour: input.accountNumber.slice(-4),
            holderName: input.holderName,
            workerNameAtSubmission: worker.fullName,
            clientRequestId: input.clientRequestId,
            requestHash,
            defaultRequested: input.defaultRequested,
          },
        });
        if (input.evidenceId)
          await tx.bankAccountEvidence.update({
            where: { id: input.evidenceId },
            data: { versionId: next.id },
          });
        await tx.workerBankAccount.update({
          where: { id: account.id },
          data: {
            latestVersionId: next.id,
            lastVersion: next.version,
            revision: { increment: 1 },
          },
        });
        await this.reserveIdentities(
          tx,
          worker,
          account.id,
          previous?.currentVersion,
          next,
        );
        const event = await this.audit(tx, worker, next, userId, 'SUBMITTED', {
          correlationId: input.clientRequestId,
        });
        return { data: await this.summary(tx, worker), events: [event] };
      },
      { timeout: 15000 },
    );
    this.notifier.emit(userId, result.events);
    return result.data;
  }
  actionHash(input) {
    return this.protection.fingerprint({
      purpose: 'bank-account-action',
      accountId: input.accountId,
      action: input.action,
      expectedRevision: input.expectedRevision,
    });
  }
  async checkAction(db, worker, input) {
    const account = await this.owned(db, worker, input.accountId);
    if (!account.isActive || account.revision !== input.expectedRevision)
      throw new ConflictException(
        'Tài khoản đã thay đổi hoặc ngừng sử dụng. Hãy tải lại.',
      );
    if (
      input.action === 'DEFAULT' &&
      (account.currentVersion?.status !== 'VERIFIED' ||
        !account.currentVersion.verificationMethod)
    )
      throw new BadRequestException(
        'Chỉ tài khoản đã xác minh có bằng chứng mới được đặt mặc định.',
      );
    return account;
  }
  async sendActionOtp(userId, raw) {
    const input = validateBankDto(BankAccountActionDto, raw),
      worker = await this.worker(this.db, userId);
    await this.checkAction(this.db, worker, input);
    return this.otp.send(userId, this.phone(worker), this.actionHash(input));
  }
  async action(userId, raw) {
    const input = validateBankDto(SubmitBankAccountActionDto, raw),
      requestHash = this.actionHash(input);
    const result = await this.db.$transaction(async (tx) => {
      const worker = await this.worker(tx, userId, true);
      const previous = await tx.bankAccountActionRequest.findUnique({
        where: { clientRequestId: input.clientRequestId },
        include: { account: true },
      });
      if (previous) {
        if (
          previous.account.workerId !== worker.id ||
          previous.requestHash !== requestHash
        )
          throw new ConflictException('Mã yêu cầu đã được dùng.');
        return { data: await this.summary(tx, worker), events: [] };
      }
      const account = await this.checkAction(tx, worker, input);
      await this.otp.claim(input, userId, this.phone(worker), requestHash);
      if (input.action === 'DEFAULT')
        await this.clearDefault(tx, worker, account.id, userId);
      await tx.workerBankAccount.update({
        where: { id: account.id },
        data:
          input.action === 'DEFAULT'
            ? { isDefault: true, revision: { increment: 1 } }
            : {
                isActive: false,
                isDefault: false,
                deactivatedAt: new Date(),
                revision: { increment: 1 },
              },
      });
      if (input.action === 'DEACTIVATE')
        await tx.bankAccountIdentity.deleteMany({
          where: { bankAccountId: account.id },
        });
      await tx.bankAccountActionRequest.create({
        data: {
          clientRequestId: input.clientRequestId,
          bankAccountId: account.id,
          requestHash,
        },
      });
      const event = await this.audit(
        tx,
        worker,
        account.currentVersion || account.latestVersion,
        userId,
        input.action === 'DEFAULT' ? 'DEFAULT_CHANGED' : 'DEACTIVATED',
        { correlationId: input.clientRequestId },
      );
      return { data: await this.summary(tx, worker), events: [event] };
    });
    this.notifier.emit(userId, result.events);
    return result.data;
  }
  async catalog(userId) {
    await this.admin(userId);
    return this.db.bank.findMany({ orderBy: { name: 'asc' } });
  }
  async saveBank(userId, id, raw) {
    await this.admin(userId);
    const input = validateBankDto(BankDto, raw);
    if (!input.name.trim())
      throw new BadRequestException('Tên ngân hàng không được để trống.');
    try {
      return await this.db.$transaction(async (tx) => {
        const bank = id
          ? await tx.bank.update({
              where: { id },
              data: { ...input, name: input.name.trim() },
            })
          : await tx.bank.create({
              data: { ...input, name: input.name.trim() },
            });
        await tx.bankAccountAudit.create({
          data: {
            bankId: bank.id,
            actorId: userId,
            action: id ? 'BANK_UPDATED' : 'BANK_CREATED',
          },
        });
        return bank;
      });
    } catch (error) {
      if (error.code === 'P2002')
        throw new ConflictException('Mã ngân hàng đã tồn tại.');
      if (error.code === 'P2025')
        throw new NotFoundException('Không tìm thấy ngân hàng.');
      throw error;
    }
  }
  async listReviews(userId, query = {}) {
    await this.admin(userId);
    const page = Math.max(
        1,
        Math.min(100000, Number.parseInt(query.page, 10) || 1),
      ),
      status = query.status || 'PENDING';
    if (
      !['PENDING', 'VERIFIED', 'REJECTED', 'SUPERSEDED', 'ALL'].includes(status)
    )
      throw new BadRequestException('Trạng thái không hợp lệ.');
    const where = {
      ...(status === 'ALL' ? {} : { status }),
      ...(query.bankId ? { bankId: String(query.bankId) } : {}),
      ...(query.search
        ? {
            OR: [
              {
                holderName: {
                  contains: String(query.search).slice(0, 100),
                  mode: 'insensitive',
                },
              },
              {
                bankAccount: {
                  worker: {
                    fullName: {
                      contains: String(query.search).slice(0, 100),
                      mode: 'insensitive',
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };
    if (query.from || query.to) {
      where.createdAt = {};
      for (const [key, op] of [
        ['from', 'gte'],
        ['to', 'lte'],
      ])
        if (query[key]) {
          const date = new Date(query[key]);
          if (!Number.isFinite(date.getTime()))
            throw new BadRequestException('Ngày lọc không hợp lệ.');
          where.createdAt[op] = date;
        }
    }
    const [rows, total] = await this.db.$transaction([
      this.db.workerBankAccountVersion.findMany({
        where,
        include: {
          bankAccount: { include: { worker: { select: { fullName: true } } } },
        },
        orderBy: [
          { createdAt: query.sort === 'oldest' ? 'asc' : 'desc' },
          { id: 'desc' },
        ],
        skip: (page - 1) * 20,
        take: 20,
      }),
      this.db.workerBankAccountVersion.count({ where }),
    ]);
    return {
      items: rows.map((row) => ({
        ...publicBankVersion(row),
        workerId: row.bankAccount.workerId,
        workerName: row.bankAccount.worker.fullName,
        revision: row.bankAccount.revision,
      })),
      page,
      total,
      totalPages: Math.ceil(total / 20),
    };
  }
  async detail(userId, id) {
    await this.admin(userId);
    const version = await this.db.workerBankAccountVersion.findUnique({
      where: { id },
      include: {
        evidence: { select: { id: true, expiresAt: true } },
        bankAccount: {
          include: {
            currentVersion: true,
            worker: { select: { fullName: true } },
          },
        },
        audits: {
          orderBy: { createdAt: 'desc' },
          select: {
            action: true,
            reason: true,
            previousStatus: true,
            newStatus: true,
            createdAt: true,
          },
        },
      },
    });
    if (!version)
      throw new NotFoundException('Không tìm thấy phiên bản tài khoản.');
    return {
      version: publicBankVersion(version),
      current: publicBankVersion(version.bankAccount.currentVersion),
      workerId: version.bankAccount.workerId,
      workerName: version.bankAccount.worker.fullName,
      revision: version.bankAccount.revision,
      isLatest:
        version.bankAccount.latestVersionId === id &&
        version.bankAccount.isActive,
      audits: version.audits,
    };
  }
  async reveal(userId, id) {
    await this.admin(userId);
    return this.db.$transaction(async (tx) => {
      const row = await tx.workerBankAccountVersion.findUnique({
        where: { id },
        include: { bankAccount: true },
      });
      if (!row)
        throw new NotFoundException('Không tìm thấy phiên bản tài khoản.');
      const accountNumber = this.protection.decrypt(
        row.encryptedAccountNumber,
        row.bankAccount.workerId,
      );
      await tx.bankAccountAudit.create({
        data: { actorId: userId, versionId: id, action: 'REVEALED' },
      });
      return { accountNumber };
    });
  }
  async review(userId, id, raw) {
    await this.admin(userId);
    const input = validateBankDto(ReviewBankAccountDto, raw),
      reason = safeBankNote(input.reason),
      note = safeBankNote(input.evidenceReviewNote);
    if (input.decision === 'REJECTED' && !reason)
      throw new BadRequestException('Cần nhập lý do yêu cầu bổ sung.');
    const result = await this.db.$transaction(async (tx) => {
      const version = await tx.workerBankAccountVersion.findUnique({
        where: { id },
        include: { evidence: true, bankAccount: { include: { worker: true } } },
      });
      if (!version)
        throw new NotFoundException('Không tìm thấy phiên bản tài khoản.');
      const worker = await this.worker(
          tx,
          version.bankAccount.worker.userId,
          true,
        ),
        account = await this.owned(tx, worker, version.bankAccountId);
      if (
        !account.isActive ||
        account.revision !== input.expectedRevision ||
        account.latestVersionId !== id ||
        account.latestVersion.status !== 'PENDING'
      )
        throw new ConflictException('Yêu cầu đã thay đổi hoặc đã xử lý.');
      if (input.decision === 'VERIFIED') {
        if (
          input.ownershipConfirmed !== true ||
          !note ||
          !version.evidence ||
          version.evidence.expiresAt <= new Date()
        )
          throw new BadRequestException(
            'Cần bằng chứng còn hiệu lực, ghi chú đối soát và xác nhận đã kiểm tra thủ công.',
          );
        await tx.$queryRaw`SELECT id FROM banks WHERE id = ${version.bankId} FOR UPDATE`;
        if (
          !(await tx.bank.findUnique({ where: { id: version.bankId } }))
            ?.isActive
        )
          throw new BadRequestException('Ngân hàng đã ngừng hỗ trợ.');
      }
      const reviewed = await tx.workerBankAccountVersion.update({
        where: { id },
        data: {
          status: input.decision,
          rejectionReason: input.decision === 'REJECTED' ? reason : null,
          verificationMethod:
            input.decision === 'VERIFIED' ? 'MANUAL_EVIDENCE_REVIEW' : null,
          evidenceReviewNote: note || null,
          reviewedBy: userId,
          reviewedAt: new Date(),
        },
      });
      const makeDefault =
        input.decision === 'VERIFIED' && version.defaultRequested;
      if (makeDefault) await this.clearDefault(tx, worker, account.id, userId);
      await tx.workerBankAccount.update({
        where: { id: account.id },
        data: {
          revision: { increment: 1 },
          ...(input.decision === 'VERIFIED'
            ? {
                currentVersionId: id,
                ...(makeDefault ? { isDefault: true } : {}),
              }
            : {}),
        },
      });
      await this.reserveIdentities(
        tx,
        worker,
        account.id,
        input.decision === 'VERIFIED' ? reviewed : account.currentVersion,
        reviewed,
      );
      const event = await this.audit(
        tx,
        worker,
        reviewed,
        userId,
        input.decision,
        { previousStatus: 'PENDING', reason: reason || note || null },
      );
      const events = [event];
      if (makeDefault)
        events.push(
          await this.audit(tx, worker, reviewed, userId, 'DEFAULT_CHANGED'),
        );
      return {
        data: publicBankVersion(reviewed),
        userId: worker.userId,
        events,
      };
    });
    this.notifier.emit(result.userId, result.events);
    return result.data;
  }
  async events(userId, query = {}) {
    const worker = await this.worker(this.db, userId),
      page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const where = {
      action: { in: eventActions },
      version: { bankAccount: { workerId: worker.id } },
    };
    const [rows, total] = await this.db.$transaction([
      this.db.bankAccountAudit.findMany({
        where,
        include: {
          version: { select: { bankAccountId: true, lastFour: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * 20,
        take: 20,
      }),
      this.db.bankAccountAudit.count({ where }),
    ]);
    return {
      items: rows.map((row) => ({
        eventId: row.id,
        accountId: row.version.bankAccountId,
        type: row.action,
        lastFour: row.version.lastFour,
        at: row.createdAt,
      })),
      page,
      totalPages: Math.ceil(total / 20),
    };
  }
}

// sizefile-exception: Existing wallet domain rules exceed helper limit; edit adds safe optional chaining on getMinimumBalance.
import { BadRequestException, ConflictException } from '@nestjs/common';
import { payableAmount } from '../vouchers/voucher.domain';
export const MIN_WORKER_BALANCE = 500000;
export async function getMinimumBalance(db) {
  const policy = await db.systemSetting?.findFirst?.({
    orderBy: { createdAt: 'asc' },
    select: { workerMinimumBalance: true },
  });
  return policy?.workerMinimumBalance ?? MIN_WORKER_BALANCE;
}
export const WALLET_ACTIVE_ORDERS = [
  'MATCHED',
  'ASSIGNED',
  'WORKER_EN_ROUTE',
  'WORKER_ARRIVING',
  'ARRIVED',
  'IN_PROGRESS',
  'AWAITING_ACCEPTANCE',
  'AWAITING_CONFIRMATION',
  'AWAITING_PAYMENT',
  'DISPUTED',
];

export function money(value) {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > 9999999999)
    throw new BadRequestException('Số tiền phải là số nguyên VND hợp lệ.');
  return amount;
}
export function orderAmounts(order) {
  const gross = money(order.finalPrice ?? order.estimatedPrice);
  const percent = Number(order.commissionPercent ?? 15);
  if (!Number.isFinite(percent) || percent < 0 || percent > 100)
    throw new BadRequestException('Tỷ lệ phí FixGo không hợp lệ.');
  const fee = Math.round((gross * percent) / 100);
  return { gross, fee, net: gross - fee, percent };
}
// All callers must hold the worker_profiles row lock before reading/updating wallet.
export async function walletFor(tx, workerId) {
  return tx.workerWallet.upsert({
    where: { workerId },
    create: { workerId, balance: 0 },
    update: {},
  });
}
export async function postLedger(
  tx,
  workerId,
  delta,
  type,
  key,
  actorId,
  note,
  orderId = null,
) {
  const existing = await tx.walletTransaction.findUnique({
    where: { idempotencyKey: key },
  });
  if (existing) return existing;
  const wallet = await walletFor(tx, workerId);
  const before = Number(wallet.balance),
    after = before + delta;
  if (!Number.isSafeInteger(after) || after < 0 || after > 9999999999)
    throw new BadRequestException('Số dư ví không đủ hoặc vượt giới hạn.');
  await tx.workerWallet.update({
    where: { id: wallet.id },
    data: { balance: after },
  });
  if (after <= (await getMinimumBalance(tx)))
    await tx.workerProfile.update({
      where: { id: workerId },
      data: { isOnline: false },
    });
  return tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      orderId,
      type,
      amount: delta,
      balanceBefore: before,
      balanceAfter: after,
      idempotencyKey: key,
      actorId,
      note,
      description: note,
    },
  });
}
export async function assertWalletCanAccept(tx, workerId, order) {
  const wallet = await walletFor(tx, workerId);
  const minimum = await getMinimumBalance(tx);
  if (Number(wallet.balance) <= minimum)
    throw new BadRequestException(
      `Ví phải trên ${minimum.toLocaleString('vi-VN')}đ để nhận đơn. Vui lòng nạp thêm tiền.`,
    );
  if (Number(wallet.balance) < orderAmounts(order).fee)
    throw new BadRequestException(
      'Số dư ví chưa đủ phí FixGo dự kiến của đơn này.',
    );
}
export async function settleDirectPayment(tx, order, actorId, method) {
  if (!['CASH', 'BANK_TRANSFER'].includes(method))
    throw new BadRequestException(
      'Chọn tiền mặt hoặc chuyển khoản trực tiếp cho thợ.',
    );
  const { gross, fee, net, percent } = orderAmounts(order);
  const payable = payableAmount(order);
  const discount = gross - payable;
  if (order.payment?.status === 'PAID') {
    if (
      Number(order.payment.amount) !== payable ||
      order.payment.method !== method
    )
      throw new ConflictException('Đơn đã được thanh toán với thông tin khác.');
    return;
  }
  if (discount > 0) await postLedger(tx, order.workerId, discount, 'BONUS', `order-voucher:${order.id}`, actorId,
    `FixGo bù voucher ${order.voucherCode || ''} · Khách giảm ${discount.toLocaleString('vi-VN')} đ`, order.id);
  await postLedger(
    tx,
    order.workerId,
    -fee,
    'COMMISSION',
    `order-fee:${order.id}`,
    actorId,
    `Phí FixGo ${percent}% · Khách trả trực tiếp cho thợ`,
    order.id,
  );
  const payment = await tx.payment.upsert({
    where: { orderId: order.id },
    create: {
      orderId: order.id,
      amount: payable,
      commissionAmount: fee,
      workerPayoutAmount: net,
      method,
      status: 'PAID',
      paidAt: new Date(),
    },
    update: {
      amount: payable,
      commissionAmount: fee,
      workerPayoutAmount: net,
      method,
      status: 'PAID',
      paidAt: new Date(),
    },
  });
  await tx.commissionRecord.upsert({
    where: { orderId: order.id },
    create: {
      orderId: order.id,
      paymentId: payment.id,
      grossAmount: gross,
      commissionRate: percent / 100,
      commissionAmount: fee,
      workerEarnings: net,
    },
    update: {},
  });
  order.payment = payment;
}

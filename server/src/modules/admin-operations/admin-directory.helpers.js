import { effectiveOrderAmount } from './admin-finance.helpers';

export function formatDirectoryUser(user) {
  const orders = user.customerOrders || [];
  const payments = orders
    .filter((o) => o.payment)
    .map((o) => ({
      ...o.payment,
      serviceName: o.service?.name || 'Dịch vụ',
      amount: Number(o.payment.amount),
    }));

  return {
    ...user,
    fullName: user.workerProfile?.fullName || user.customerProfile?.fullName || user.name || '',
    orders: orders.map((o) => ({ ...o, effectivePrice: effectiveOrderAmount(o) })),
    payments,
    supportTickets: user.supportTickets || [],
  };
}

export function formatDirectoryWorker(worker, { orderStats, activeOrders, paidPayments, recentOrders }) {
  const statusCounts = Object.fromEntries(orderStats.map((s) => [s.status, s._count._all]));
  const completed = statusCounts.COMPLETED || 0;
  const cancelled = statusCounts.CANCELLED || 0;
  const total = orderStats.reduce((acc, s) => acc + s._count._all, 0);

  return {
    ...worker,
    metrics: {
      totalOrders: total,
      completedOrders: completed,
      cancelledOrders: cancelled,
      cancellationRate: total > 0 ? Number(((cancelled / total) * 100).toFixed(1)) : 0,
      grossEarnings: Number(paidPayments._sum?.amount || 0),
      commissionTotal: Number(paidPayments._sum?.commissionAmount || 0),
      netEarnings: Number(paidPayments._sum?.workerPayoutAmount || 0),
      walletBalance: Number(worker.workerWallet?.balance || 0),
    },
    activeOrders,
    recentOrders: recentOrders.map((o) => ({ ...o, effectivePrice: effectiveOrderAmount(o) })),
    walletTransactions: (worker.workerWallet?.transactions || []).map((t) => ({
      ...t,
      amount: Number(t.amount),
      balanceBefore: t.balanceBefore != null ? Number(t.balanceBefore) : null,
      balanceAfter: t.balanceAfter != null ? Number(t.balanceAfter) : null,
    })),
    maskedBankAccounts: worker.bankAccounts.map((b) => ({
      id: b.id,
      isDefault: b.isDefault,
      ...(b.currentVersion ? b.currentVersion : { status: 'PENDING', lastFour: '****' }),
    })),
  };
}

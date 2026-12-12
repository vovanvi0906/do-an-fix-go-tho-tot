export function formatDashboardActivities(orders, workers, limit = 10) {
  const rows = [
    ...orders.map((o) => ({
      id: `ord-${o.id}`,
      type: `ORDER_${o.status}`,
      title:
        o.status === 'COMPLETED'
          ? 'Đơn hoàn tất'
          : o.status === 'CANCELLED'
            ? 'Đơn đã hủy'
            : o.status === 'DISPUTED'
              ? 'Đơn tranh chấp'
              : 'Đơn dịch vụ',
      description: `${o.service?.name || 'Dịch vụ'} • Khách: ${o.customer?.name || 'Khách hàng'}`,
      createdAt: o.createdAt,
      status: o.status,
    })),
    ...workers.map((w) => ({
      id: `wkr-${w.id}`,
      type: w.approvalStatus === 'APPROVED' ? 'WORKER_APPROVED' : 'WORKER_REGISTER',
      title: w.approvalStatus === 'APPROVED' ? 'Duyệt hồ sơ thợ' : 'Thợ mới đăng ký',
      description: `Thợ: ${w.fullName || 'Đối tác'} • ${w.approvalStatus}`,
      createdAt: w.createdAt,
      status: w.approvalStatus,
    })),
  ];
  return rows.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, limit);
}

export function formatCategoryDistribution(categories, timeframe = 'month') {
  const palette = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#06b6d4', '#ec4899'];
  const raw = categories.map((cat, idx) => ({
    id: cat.id,
    name: cat.name,
    count: cat.services.reduce((acc, s) => acc + (s._count?.orders || 0), 0),
    color: palette[idx % palette.length],
  }));
  const totalOrders = raw.reduce((s, r) => s + r.count, 0);
  return {
    totalOrders,
    distribution: raw
      .map((r) => ({ ...r, percentage: totalOrders > 0 ? Math.round((r.count / totalOrders) * 100) : 0 }))
      .sort((a, b) => b.count - a.count),
    timeframe,
  };
}

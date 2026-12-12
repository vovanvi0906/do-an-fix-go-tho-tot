import { csvEscape, effectiveOrderAmount } from './admin-finance.helpers';

export function buildAnalyticsSeries(orders, timeRange) {
  const map = new Map();
  for (const o of orders) {
    const d = new Date(o.createdAt);
    const label = timeRange === 'today'
      ? `${String(Math.floor(d.getHours() / 4) * 4 + 4).padStart(2, '0')}:00`
      : timeRange === 'year'
        ? `T${d.getMonth() + 1}`
        : d.toISOString().slice(0, 10);
    const item = map.get(label) || { label, gmv: 0, revenue: 0, commission: 0, orders: 0, completed: 0 };
    item.orders += 1;
    if (o.status === 'COMPLETED') {
      item.completed += 1;
      const gmvVal = Number(o.payment?.status === 'PAID' ? o.payment.amount : effectiveOrderAmount(o));
      const commVal = Number(o.commissionRecord?.commissionAmount || 0);
      item.gmv += gmvVal;
      item.commission += commVal;
      item.revenue += commVal;
    }
    map.set(label, item);
  }
  const points = Array.from(map.values());
  return {
    points,
    totalGmv: points.reduce((s, p) => s + p.gmv, 0),
    totalRevenue: points.reduce((s, p) => s + p.commission, 0),
    totalOrders: points.reduce((s, p) => s + p.orders, 0),
    timeRange,
  };
}

export function buildAnalyticsCsv(ov, rev, dist) {
  const lines = [
    'BÁO CÁO PHÂN TÍCH TÀI CHÍNH & VẬN HÀNH FIXGO',
    `Kỳ thống kê,${csvEscape(ov.timeRange)}`,
    `Tổng GMV (VND),${ov.totalGmv}`,
    `Doanh thu hoa hồng FixGo (VND),${ov.totalCommission}`,
    `Thu nhập ròng thợ (VND),${ov.totalWorkerNet}`,
    `Tổng đơn hàng,${ov.totalOrders}`,
    `Hoàn thành,${ov.completedOrders}`,
    `Hủy,${ov.cancelledOrders}`,
    `Tranh chấp,${ov.disputedOrders}`,
    '',
    'Mốc thời gian,GMV (VND),Hoa hồng (VND),Tổng đơn,Hoàn thành',
    ...rev.points.map((p) => [csvEscape(p.label), p.gmv, p.commission, p.orders, p.completed].join(',')),
    '',
    'Danh mục,Số đơn,Tỷ lệ (%)',
    ...dist.map((d) => [csvEscape(d.name), d.orders, `${d.percentage}%`].join(',')),
  ];
  return {
    fileName: `FixGo_Report_${ov.timeRange}_${Date.now()}.csv`,
    content: '\uFEFF' + lines.join('\n'),
    mimeType: 'text/csv; charset=utf-8',
  };
}

export function formatTopWorkers(workers) {
  return workers.map((w) => {
    const paidOrders = (w.orders || []).filter((o) => o.payment?.status === 'PAID');
    return {
      id: w.id,
      fullName: w.fullName,
      specialty: w.workerServices?.[0]?.service?.name || w.skills?.[0] || 'Kỹ thuật viên',
      ratingAvg: Number(w.ratingAvg || 5),
      totalJobs: w.orders?.length || 0,
      totalEarned: paidOrders.reduce((s, o) => s + Number(o.payment.workerPayoutAmount || 0), 0),
      commissionPaid: paidOrders.reduce((s, o) => s + Number(o.payment.commissionAmount || 0), 0),
      isOnline: Boolean(w.isOnline),
    };
  }).sort((a, b) => b.totalJobs - a.totalJobs || b.ratingAvg - a.ratingAvg).slice(0, 5);
}

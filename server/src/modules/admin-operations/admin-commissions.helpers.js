import { csvEscape, effectiveOrderAmount, parseDateRange } from './admin-finance.helpers';

export function buildCommissionWhere(query = {}) {
  const { startDate, endDate } = parseDateRange(query);
  const where = {};
  if (startDate) where.createdAt = { gte: startDate, lte: endDate };
  if (query.paymentMethod && query.paymentMethod !== 'ALL') {
    where.payment = { is: { method: query.paymentMethod } };
  }
  const orderFilter = {};
  if (query.categoryId && query.categoryId !== 'ALL') orderFilter.categoryId = query.categoryId;
  if (query.workerId && query.workerId !== 'ALL') orderFilter.workerId = query.workerId;
  if (query.search?.trim()) {
    const q = query.search.trim();
    where.OR = [
      { orderId: { contains: q, mode: 'insensitive' } },
      { order: { worker: { fullName: { contains: q, mode: 'insensitive' } } } },
      { order: { service: { name: { contains: q, mode: 'insensitive' } } } },
    ];
  }
  if (Object.keys(orderFilter).length) where.order = { ...(where.order || {}), ...orderFilter };
  return where;
}

export function formatCommissionRow(r) {
  return {
    id: r.id,
    orderId: r.orderId,
    worker: r.order?.worker || null,
    category: r.order?.category || null,
    service: r.order?.service || null,
    grossAmount: Number(r.grossAmount),
    commissionPercent: Number(r.order?.commissionPercent ?? Number(r.commissionRate) * 100),
    commissionAmount: Number(r.commissionAmount),
    workerEarnings: Number(r.workerEarnings),
    paymentMethod: r.payment?.method || 'CASH',
    paymentStatus: r.payment?.status || 'PAID',
    paidAt: r.payment?.paidAt || r.createdAt,
    createdAt: r.createdAt,
  };
}

export function groupCommissionAnalytics(rows) {
  const byDate = new Map(), byCategory = new Map(), byWorker = new Map();
  for (const r of rows) {
    const day = r.createdAt.toISOString().slice(0, 10);
    const currDay = byDate.get(day) || { label: day, gmv: 0, commission: 0, net: 0, count: 0 };
    currDay.gmv += Number(r.grossAmount); currDay.commission += Number(r.commissionAmount);
    currDay.net += Number(r.workerEarnings); currDay.count += 1;
    byDate.set(day, currDay);

    const catName = r.order?.category?.name || 'Khác';
    const cEntry = byCategory.get(catName) || { name: catName, gmv: 0, commission: 0, count: 0 };
    cEntry.gmv += Number(r.grossAmount); cEntry.commission += Number(r.commissionAmount); cEntry.count += 1;
    byCategory.set(catName, cEntry);

    if (r.order?.worker) {
      const wKey = r.order.worker.id;
      const wEntry = byWorker.get(wKey) || { id: wKey, fullName: r.order.worker.fullName || 'Thợ', gmv: 0, commission: 0, net: 0, count: 0 };
      wEntry.gmv += Number(r.grossAmount); wEntry.commission += Number(r.commissionAmount);
      wEntry.net += Number(r.workerEarnings); wEntry.count += 1;
      byWorker.set(wKey, wEntry);
    }
  }
  return {
    timeline: Array.from(byDate.values()),
    byCategory: Array.from(byCategory.values()).sort((a, b) => b.commission - a.commission),
    byWorker: Array.from(byWorker.values()).sort((a, b) => b.commission - a.commission).slice(0, 10),
  };
}

export function sumExpectedActiveCommission(activeOrders) {
  return activeOrders.reduce((sum, o) => {
    const gross = effectiveOrderAmount(o);
    return sum + Math.round((gross * Number(o.commissionPercent ?? 15)) / 100);
  }, 0);
}

export function buildCommissionCsv(rows) {
  const header = ['Mã đơn', 'Thợ', 'Danh mục', 'Dịch vụ', 'GMV (VND)', 'Tỷ lệ (%)', 'Hoa hồng (VND)', 'Thợ nhận (VND)', 'Phương thức', 'Trạng thái', 'Thời gian'];
  const lines = [header.map(csvEscape).join(',')];
  for (const row of rows) {
    lines.push([
      row.orderId, row.worker?.fullName || 'N/A', row.category?.name || 'N/A', row.service?.name || 'N/A',
      row.grossAmount, row.commissionPercent, row.commissionAmount, row.workerEarnings,
      row.paymentMethod, row.paymentStatus, new Date(row.createdAt).toLocaleString('vi-VN'),
    ].map(csvEscape).join(','));
  }
  return { fileName: `FixGo_Hoa_Hong_${Date.now()}.csv`, content: '\uFEFF' + lines.join('\n') };
}

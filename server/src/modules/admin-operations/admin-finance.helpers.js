export function parseDateRange(query = {}, defaultDays = null) {
  const { timeRange, timeframe, dateFrom, dateTo } = query;
  const range = timeRange || timeframe;
  const now = new Date();
  let start = dateFrom ? new Date(dateFrom) : null;
  let end = dateTo ? new Date(dateTo) : null;

  if (end && !Number.isNaN(end.getTime())) {
    end.setHours(23, 59, 59, 999);
  } else {
    end = new Date(now);
  }

  if (!start || Number.isNaN(start.getTime())) {
    start = new Date(now);
    if (range === 'today') {
      start.setHours(0, 0, 0, 0);
    } else if (range === '7days' || range === 'week') {
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else if (range === 'year') {
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    } else if (range === 'month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    } else if (defaultDays) {
      start.setDate(start.getDate() - defaultDays);
      start.setHours(0, 0, 0, 0);
    } else {
      start = null;
    }
  } else {
    start.setHours(0, 0, 0, 0);
  }

  return { startDate: start, endDate: start ? end : null };
}

export function previousPeriodBounds(startDate, endDate) {
  if (!startDate || !endDate) return { prevStart: null, prevEnd: null };
  const durationMs = Math.max(1, endDate.getTime() - startDate.getTime());
  const prevEnd = new Date(startDate.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs);
  return { prevStart, prevEnd };
}

export function calcGrowthPercent(current, previous) {
  const curr = Number(current || 0);
  const prev = Number(previous || 0);
  if (prev === 0) return curr === 0 ? 0 : null;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

export function formatMoney(n) {
  return Number(n || 0);
}

export function effectiveOrderAmount(order) {
  return Number(order?.finalPrice ?? order?.estimatedPrice ?? order?.totalPrice ?? 0);
}

export function parsePage(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 15));
  return { page, limit, skip: (page - 1) * limit };
}

export function csvEscape(value) {
  const str = String(value ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

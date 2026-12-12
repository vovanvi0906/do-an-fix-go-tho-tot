// Display adapter only: missing data must never be confused with a confirmed zero.
export const formatCurrency = amount => amount == null || amount === '' || !Number.isFinite(Number(amount))
  ? '—' : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount));

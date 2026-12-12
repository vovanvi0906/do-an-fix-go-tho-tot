export const formatCurrency = (amount) => {
  if (amount === undefined || amount === null || amount === '' || !Number.isFinite(Number(amount))) return '—';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount));
};

export const formatVND = (amount) => formatCurrency(amount);

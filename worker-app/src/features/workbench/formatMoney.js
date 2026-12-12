export const money = value => value == null || value === '' || !Number.isFinite(Number(value))
  ? '—' : `${Number(value).toLocaleString('vi-VN')} ₫`;

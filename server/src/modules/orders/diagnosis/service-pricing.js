export function formatPriceRange(min, max, unit = 'lần') {
  const minNum = min == null ? null : Number(min);
  if (minNum == null || !Number.isFinite(minNum))
    return {
      min: null,
      max: null,
      unit,
      formatted: 'Thợ báo giá sau kiểm tra',
    };
  const maxNum = max == null ? null : Number(max);
  const formatted =
    maxNum == null
      ? `Từ ${minNum.toLocaleString('vi-VN')} đ / ${unit}`
      : `${minNum.toLocaleString('vi-VN')} đ ~ ${maxNum.toLocaleString('vi-VN')} đ / ${unit}`;
  return { min: minNum, max: maxNum, unit, formatted };
}


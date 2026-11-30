// Lowercase + strip Vietnamese diacritics so "thu nhap" matches "Thu nhập".
export function normalizeVietnamese(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

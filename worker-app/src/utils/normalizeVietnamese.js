// Lowercase + strip Vietnamese diacritics so "may lanh" matches "Máy lạnh".
export function normalizeVietnamese(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

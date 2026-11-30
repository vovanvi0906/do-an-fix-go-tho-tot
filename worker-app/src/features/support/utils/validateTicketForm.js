import { SUPPORT_LIMITS as L } from '../constants/statuses';
import { TICKET_CATEGORIES } from '../constants/categories';

// Mirrors backend DTO rules so users get instant feedback; the backend stays authoritative.
export function validateTicketForm({ category, subject, description }) {
  const errors = {};
  if (!TICKET_CATEGORIES.some((c) => c.key === category)) errors.category = 'Vui lòng chọn loại vấn đề.';
  const s = subject.trim();
  if (!s) errors.subject = 'Vui lòng nhập tiêu đề.';
  else if (s.length < L.subjectMin || s.length > L.subjectMax) errors.subject = `Tiêu đề cần từ ${L.subjectMin} đến ${L.subjectMax} ký tự.`;
  const d = description.trim();
  if (!d) errors.description = 'Vui lòng mô tả chi tiết vấn đề.';
  else if (d.length < L.descriptionMin || d.length > L.descriptionMax) errors.description = `Mô tả cần từ ${L.descriptionMin} đến ${L.descriptionMax} ký tự.`;
  return errors;
}

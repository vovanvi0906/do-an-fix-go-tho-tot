import { TECHNICAL_CONTEXT_KEYS } from './support.constants';

// Keeps only whitelisted, short, non-sensitive device fields for TECHNICAL reports.
export function sanitizeTechnicalContext(category, raw) {
  if (category !== 'TECHNICAL' || raw == null || raw === '') return null;
  let value = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const clean = {};
  for (const key of TECHNICAL_CONTEXT_KEYS) {
    const v = value[key];
    if (typeof v === 'string' || typeof v === 'number')
      clean[key] = String(v).slice(0, 80);
  }
  return Object.keys(clean).length ? clean : null;
}

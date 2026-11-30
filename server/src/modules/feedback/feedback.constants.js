export const FEEDBACK_CATEGORIES = Object.freeze([
  'APP_FEEDBACK',
  'FEATURE_IDEA',
  'BUG_REPORT',
  'SERVICE_QUALITY',
  'UI_UX',
  'OTHER',
]);

export const FEEDBACK_STATUSES = Object.freeze(['NEW', 'READ', 'REPLIED']);

export const FEEDBACK_LIMITS = Object.freeze({
  titleMin: 4,
  titleMax: 150,
  contentMin: 10,
  contentMax: 2000,
  replyMin: 2,
  replyMax: 2000,
});

export function generateFeedbackCode() {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `GY-${year}-${suffix}`;
}

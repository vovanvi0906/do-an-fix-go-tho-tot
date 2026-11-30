import { FAQ_JOBS } from './faqJobs';
import { FAQ_FACE } from './faqFace';
import { FAQ_PAYMENT } from './faqPayment';
import { FAQ_ACCOUNT } from './faqAccount';
import { FAQ_TECHNICAL } from './faqTechnical';
import { FAQ_SAFETY } from './faqSafety';

export { EMERGENCY_NOTICE } from './faqSafety';
export const FAQ_ITEMS = [...FAQ_JOBS, ...FAQ_FACE, ...FAQ_PAYMENT, ...FAQ_ACCOUNT, ...FAQ_TECHNICAL, ...FAQ_SAFETY];
// Shown on the Help Center home before any search/topic is chosen.
export const FEATURED_FAQ_IDS = ['job-no-orders', 'face-failed', 'pay-when', 'job-acceptance'];

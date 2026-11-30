// Support Ticket constants. Independent from the order FSM by design.
export const SUPPORT_CATEGORIES = Object.freeze([
  'ORDER',
  'PAYMENT',
  'FACE_VERIFICATION',
  'ACCOUNT',
  'TECHNICAL',
  'DISPUTE',
  'SAFETY',
  'OTHER',
]);
export const SUPPORT_STATUSES = Object.freeze([
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
]);
export const REQUESTER_ROLES = Object.freeze(['WORKER', 'CUSTOMER']);

export const SUPPORT_LIMITS = Object.freeze({
  subjectMin: 5,
  subjectMax: 120,
  descriptionMin: 10,
  descriptionMax: 2000,
  messageMax: 2000,
  noteMax: 1000,
  attachmentMax: 3,
  attachmentBytes: 5 * 1024 * 1024,
  ticketsPerHour: 10,
  pageMax: 50,
});

export const ATTACHMENT_MIME = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
export const ATTACHMENT_URL_TTL_SECONDS = 600;

// Socket event contract (namespace /orders, rooms user:<id> and admin_orders_room).
export const SUPPORT_SOCKET_EVENT = 'support:ticket_updated';
export const SUPPORT_EVENTS = Object.freeze({
  CREATED: 'SUPPORT_TICKET_CREATED',
  ASSIGNED: 'SUPPORT_TICKET_ASSIGNED',
  REPLIED: 'SUPPORT_TICKET_REPLIED',
  REQUESTER_REPLIED: 'SUPPORT_TICKET_REQUESTER_REPLIED',
  STATUS_UPDATED: 'SUPPORT_TICKET_STATUS_UPDATED',
});

// Technical context keys accepted for TECHNICAL reports. Anything else is dropped.
export const TECHNICAL_CONTEXT_KEYS = Object.freeze([
  'appVersion',
  'buildNumber',
  'platform',
  'osVersion',
  'screen',
  'occurredAt',
]);

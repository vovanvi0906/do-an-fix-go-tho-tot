// Display statuses derived from (approvalStatus, isAvailable, service offered):
// PENDING | REJECTED | ACTIVE (approved + available) | INACTIVE (approved, paused by worker)
// | DISABLED (approved but the platform no longer offers the service).
export const DISPLAY_STATUSES = Object.freeze([
  'ACTIVE',
  'PENDING',
  'REJECTED',
  'INACTIVE',
  'DISABLED',
]);
export const APPROVAL_STATUSES = Object.freeze([
  'PENDING',
  'APPROVED',
  'REJECTED',
]);

export const WORKER_SERVICE_LIMITS = Object.freeze({
  requestMax: 20,
  reasonMin: 5,
  reasonMax: 500,
  bulkMax: 50,
  pageMax: 50,
});

// Socket event on the existing authenticated /orders namespace.
export const WORKER_SERVICE_SOCKET_EVENT = 'worker-service:updated';
export const WORKER_SERVICE_EVENTS = Object.freeze({
  REQUESTED: 'WORKER_SERVICE_REQUESTED',
  APPROVED: 'WORKER_SERVICE_APPROVED',
  REJECTED: 'WORKER_SERVICE_REJECTED',
  AVAILABILITY_CHANGED: 'WORKER_SERVICE_AVAILABILITY_CHANGED',
});

export const DISPUTE_WORKFLOW_MAP = {
  OPEN: { dbStatus: 'OPEN', label: 'Mới tiếp nhận' },
  IN_REVIEW: { dbStatus: 'IN_PROGRESS', subStatus: 'IN_REVIEW', label: 'Đang xem xét' },
  WAITING_RESPONSE: { dbStatus: 'IN_PROGRESS', subStatus: 'WAITING_RESPONSE', label: 'Chờ phản hồi' },
  RESOLVED: { dbStatus: 'RESOLVED', label: 'Đã giải quyết' },
  CLOSED: { dbStatus: 'CLOSED', label: 'Đã đóng' },
};

export const DISPUTE_CLASSIFICATIONS = [
  'SERVICE_QUALITY',
  'WORKER_NO_SHOW',
  'INCOMPLETE_WORK',
  'CUSTOMER_NO_ACCEPTANCE',
  'CUSTOMER_NON_PAYMENT',
  'EXTRA_FEE_DISPUTE',
  'PROPERTY_DAMAGE',
  'PAYMENT_MISMATCH',
  'MISCONDUCT',
  'OTHER',
];

export const DISPUTE_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export function resolveDisputeStage(ticket) {
  const ctx = ticket?.technicalContext || {};
  if (ticket.status === 'IN_PROGRESS' && ctx.subStatus === 'WAITING_RESPONSE') {
    return 'WAITING_RESPONSE';
  }
  if (ticket.status === 'IN_PROGRESS') return 'IN_REVIEW';
  return ticket.status;
}

export function formatDisputeRow(t) {
  const ctx = t.technicalContext || {};
  const stage = resolveDisputeStage(t);
  const ageHours = (Date.now() - new Date(t.createdAt).getTime()) / 3600000;
  const overdue = ['OPEN', 'IN_REVIEW', 'WAITING_RESPONSE'].includes(stage) && ageHours > 24;

  return {
    id: t.id,
    ticketCode: t.ticketCode,
    subject: t.subject,
    description: t.description,
    status: t.status,
    stage,
    priority: ctx.priority || 'MEDIUM',
    disputeType: ctx.disputeType || 'OTHER',
    overdue,
    requesterRole: t.requesterRole,
    requester: t.requester ? { id: t.requester.id, name: t.requester.name, phone: t.requester.phone, email: t.requester.email } : null,
    assignedAdmin: t.assignedAdmin ? { id: t.assignedAdmin.id, name: t.assignedAdmin.name } : null,
    order: t.order ? {
      id: t.order.id,
      status: t.order.status,
      estimatedPrice: Number(t.order.estimatedPrice || 0),
      finalPrice: t.order.finalPrice != null ? Number(t.order.finalPrice) : null,
      worker: t.order.worker ? { id: t.order.worker.id, fullName: t.order.worker.fullName } : null,
      serviceName: t.order.service?.name || null,
    } : null,
    resolutionNote: t.resolutionNote,
    version: t.version,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    lastActivityAt: t.lastActivityAt,
  };
}

import { canRequesterClose, canRequesterReply } from './support-ticket-fsm';

// Only fields a viewer needs. No embeddings, tokens, payment or face data ever reach here.
export const STAFF_DISPLAY_NAME = 'FixGo Hỗ trợ';

export const orderSummary = (order) =>
  order
    ? {
        id: order.id,
        code: `#${order.id.slice(0, 8).toUpperCase()}`,
        status: order.status,
        serviceName: order.service?.name || order.category?.name || null,
      }
    : null;

const attachmentView = (signUrl) => (a) => ({
  id: a.id,
  fileName: a.fileName,
  fileType: a.fileType,
  fileSize: a.fileSize,
  url: signUrl(a.storageKey, a.fileType),
});

export const hasUnreadUpdate = (t) =>
  Boolean(
    t.lastStaffActivityAt &&
    (!t.requesterReadAt || t.lastStaffActivityAt > t.requesterReadAt),
  );

export function requesterTicketView(t, signUrl) {
  return {
    id: t.id,
    ticketCode: t.ticketCode,
    category: t.category,
    subject: t.subject,
    description: t.description,
    status: t.status,
    order: orderSummary(t.order),
    resolutionNote: t.resolutionNote,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    lastActivityAt: t.lastActivityAt,
    resolvedAt: t.resolvedAt,
    closedAt: t.closedAt,
    hasUnreadUpdate: hasUnreadUpdate(t),
    canReply: canRequesterReply(t.status),
    canClose: canRequesterClose(t.status),
    attachments: signUrl
      ? (t.attachments || []).map(attachmentView(signUrl))
      : undefined,
  };
}

export function messageView(m, viewerId, staffView = false) {
  const isStaff = m.senderRole === 'ADMIN';
  const displayName =
    isStaff && !staffView
      ? STAFF_DISPLAY_NAME
      : m.sender?.name || (isStaff ? STAFF_DISPLAY_NAME : 'Người gửi');
  return {
    id: m.id,
    body: m.body,
    createdAt: m.createdAt,
    sender: {
      role: m.senderRole,
      isMine: m.senderId === viewerId,
      isStaff,
      displayName,
    },
  };
}

const person = (u) =>
  u ? { id: u.id, name: u.name || null, role: u.role } : null;

export function adminTicketView(t, signUrl) {
  return {
    ...requesterTicketView(t, signUrl),
    hasUnreadUpdate: undefined,
    canReply: undefined,
    canClose: undefined,
    version: t.version,
    requesterRole: t.requesterRole,
    requester: t.requester
      ? {
          ...person(t.requester),
          phone: t.requester.phone,
          email: t.requester.email,
        }
      : null,
    assignedAdmin: person(t.assignedAdmin),
    technicalContext: t.technicalContext || null,
    histories: t.histories?.map((h) => ({
      id: h.id,
      action: h.action,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      note: h.note,
      createdAt: h.createdAt,
      actor: person(h.actor),
    })),
  };
}

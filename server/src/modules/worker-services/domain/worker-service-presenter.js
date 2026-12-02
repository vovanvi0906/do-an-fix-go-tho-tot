import { isServiceOffered } from './eligibility';

export const SERVICE_INCLUDE = {
  service: { include: { category: true, target: true } },
};

export function displayStatus(row) {
  if (row.approvalStatus === 'PENDING') return 'PENDING';
  if (row.approvalStatus === 'REJECTED') return 'REJECTED';
  if (!isServiceOffered(row.service)) return 'DISABLED';
  return row.isAvailable ? 'ACTIVE' : 'INACTIVE';
}

// Actions are computed server-side so the client never shows a button the API would refuse.
export function workerServiceView(row, profileApproved = true) {
  const status = displayStatus(row);
  const offered = isServiceOffered(row.service);
  const s = row.service || {};
  return {
    id: row.id,
    serviceId: row.serviceId,
    serviceName: s.name || null,
    basePrice: s.basePrice == null ? null : Number(s.basePrice),
    maxPrice: s.maxPrice == null ? null : Number(s.maxPrice),
    unit: s.unit || null,
    category: s.category ? { id: s.category.id, name: s.category.name } : null,
    target: s.target ? { id: s.target.id, name: s.target.name } : null,
    status,
    approvalStatus: row.approvalStatus,
    isAvailable: row.isAvailable,
    offered,
    rejectionReason: row.rejectionReason || null,
    requestedAt: row.requestedAt,
    reviewedAt: row.reviewedAt,
    version: row.version,
    actions: {
      deactivate: status === 'ACTIVE',
      reactivate: status === 'INACTIVE' && offered && profileApproved,
      resubmit: status === 'REJECTED' && offered && profileApproved,
    },
  };
}

export function summarize(views) {
  const summary = {
    ACTIVE: 0,
    PENDING: 0,
    REJECTED: 0,
    INACTIVE: 0,
    DISABLED: 0,
  };
  views.forEach((v) => {
    summary[v.status] += 1;
  });
  return summary;
}

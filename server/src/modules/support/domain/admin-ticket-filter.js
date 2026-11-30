export const ADMIN_LIST_INCLUDE = {
  order: {
    select: {
      id: true,
      status: true,
      service: { select: { name: true } },
      category: { select: { name: true } },
    },
  },
  requester: {
    select: { id: true, name: true, role: true, phone: true, email: true },
  },
  assignedAdmin: { select: { id: true, name: true, role: true } },
};

const searchClause = (q) => [
  { ticketCode: { contains: q, mode: 'insensitive' } },
  { subject: { contains: q, mode: 'insensitive' } },
  { requester: { name: { contains: q, mode: 'insensitive' } } },
  { requester: { phone: { contains: q } } },
  { orderId: { startsWith: q.replace(/^#/, '').toLowerCase() } },
];

// All filters except status (stats are grouped by status over this base).
export function adminWhere(dto, adminId) {
  const where = {};
  if (dto.category && dto.category !== 'ALL') where.category = dto.category;
  if (dto.assignee === 'ME') where.assignedAdminId = adminId;
  if (dto.assignee === 'UNASSIGNED') where.assignedAdminId = null;
  if (dto.from || dto.to) {
    where.createdAt = {
      ...(dto.from ? { gte: new Date(dto.from) } : {}),
      ...(dto.to ? { lte: new Date(dto.to) } : {}),
    };
  }
  const q = dto.search?.trim();
  if (q) where.OR = searchClause(q);
  return where;
}

import { workerServiceView } from './worker-service-presenter';

export const WORKER_SELECT = {
  select: {
    id: true,
    fullName: true,
    approvalStatus: true,
    user: { select: { id: true, name: true, phone: true, email: true } },
  },
};

// The review queue only covers APPROVED partners; services of a profile still under
// review are approved together with that profile (existing profile approval flow).
export function baseWhere(dto) {
  const where = { worker: { approvalStatus: 'APPROVED' } };
  if (dto.workerId) where.workerId = dto.workerId;
  if (dto.categoryId) where.service = { categoryId: dto.categoryId };
  const q = dto.search?.trim();
  if (q) {
    where.OR = [
      { service: { name: { contains: q, mode: 'insensitive' } } },
      { worker: { fullName: { contains: q, mode: 'insensitive' } } },
      { worker: { user: { phone: { contains: q } } } },
    ];
  }
  return where;
}

export const requestView = (row) => ({
  ...workerServiceView(row),
  worker: {
    id: row.worker.id,
    fullName: row.worker.fullName || row.worker.user?.name || null,
    phone: row.worker.user?.phone || null,
  },
});

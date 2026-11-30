import { ForbiddenException } from '@nestjs/common';
export async function requireBankWorker(db, userId, lock = false) {
  if (lock)
    await db.$queryRaw`SELECT w.id FROM worker_profiles w JOIN users u ON u.id = w."userId" WHERE w."userId" = ${userId} FOR UPDATE OF w, u`;
  const worker = await db.workerProfile.findUnique({
    where: { userId },
    include: { user: true },
  });
  if (
    !worker ||
    worker.user.role !== 'WORKER' ||
    worker.user.status !== 'ACTIVE'
  )
    throw new ForbiddenException('Cần tài khoản thợ đang hoạt động.');
  return worker;
}
export async function requireBankAdmin(db, userId) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (user?.role !== 'ADMIN' || user.status !== 'ACTIVE')
    throw new ForbiddenException('Cần quyền quản trị viên.');
}

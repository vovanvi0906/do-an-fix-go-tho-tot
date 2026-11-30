import { NotFoundException } from '@nestjs/common';

// Locks the caller's worker profile row (same lock order as order acceptance: worker first),
// so service changes and accepting an order are serialized per worker.
export async function lockWorkerByUser(tx, userId) {
  const rows = await tx.$queryRaw`
    SELECT "id", "userId", "approvalStatus"::text AS "approvalStatus", "isOnline"
    FROM "worker_profiles" WHERE "userId" = ${userId} FOR UPDATE`;
  if (!rows.length) {
    throw new NotFoundException({
      code: 'WORKER_PROFILE_NOT_FOUND',
      message: 'Không tìm thấy hồ sơ thợ',
    });
  }
  return rows[0];
}

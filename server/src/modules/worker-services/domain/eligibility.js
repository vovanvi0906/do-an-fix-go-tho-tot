import { Prisma } from '@prisma/client';

// A service is "offered" when the service, its category and (if any) its target are active.
export const OFFERED_SERVICE_WHERE = Object.freeze({
  isActive: true,
  category: { isActive: true },
  OR: [{ targetId: null }, { target: { isActive: true } }],
});

export const isServiceOffered = (service) =>
  Boolean(
    service?.isActive &&
    service.category?.isActive !== false &&
    (!service.targetId || service.target?.isActive !== false),
  );

// Dispatch scope: APPROVED + available + offered, matching the order's service
// (or its category for legacy orders without serviceId).
export function eligibleWorkerServiceWhere(workerId, order = null) {
  const scope = order
    ? order.serviceId
      ? { id: order.serviceId }
      : { categoryId: order.categoryId }
    : {};
  return {
    workerId,
    approvalStatus: 'APPROVED',
    isAvailable: true,
    service: { ...OFFERED_SERVICE_WHERE, ...scope },
  };
}

// Same rule as SQL for the raw matching query (alias `wp` = worker_profiles).
export function eligibleServiceSql(order) {
  const scope = order.serviceId
    ? Prisma.sql`s."id" = ${order.serviceId}`
    : Prisma.sql`s."categoryId" = ${order.categoryId}`;
  return Prisma.sql`EXISTS (
    SELECT 1 FROM "worker_services" ws
    JOIN "services" s ON s."id" = ws."serviceId"
    JOIN "service_categories" c ON c."id" = s."categoryId"
    LEFT JOIN "service_targets" t ON t."id" = s."targetId"
    WHERE ws."workerId" = wp."id"
      AND ws."approvalStatus" = 'APPROVED'
      AND ws."isAvailable" = true
      AND s."isActive" = true AND c."isActive" = true
      AND (s."targetId" IS NULL OR t."isActive" = true)
      AND ${scope}
  )`;
}

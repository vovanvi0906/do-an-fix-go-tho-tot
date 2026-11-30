// Profile metric from GET /workers/me: only approved, not paused, still-offered services count.
export function countActiveServices(workerServices = []) {
  return workerServices.filter(
    (ws) =>
      ws.approvalStatus === 'APPROVED' &&
      ws.isAvailable !== false &&
      ws.service?.isActive !== false &&
      ws.service?.category?.isActive !== false &&
      (!ws.service?.targetId || ws.service?.target?.isActive !== false),
  ).length;
}

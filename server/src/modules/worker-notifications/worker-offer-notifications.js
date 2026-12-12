// Existing dispatch eligibility selects recipients; recheck basic activity before
// persisting an offer and route to the live job list, never an unassigned private job.
export async function persistWorkerOfferNotifications(
  prisma,
  workers,
  orderData,
) {
  if (!orderData?.id) return;
  const order = await prisma.order.findUnique({
    where: { id: orderData.id },
    select: { status: true, workerId: true },
  });
  if (
    !order ||
    order.workerId ||
    !['SEARCHING_WORKER', 'SEARCHING', 'CREATED'].includes(order.status)
  )
    return;
  const ids = [
    ...new Set(
      workers.map((worker) => worker.workerId || worker.id).filter(Boolean),
    ),
  ];
  const recipients = await prisma.workerProfile.findMany({
    where: {
      id: { in: ids },
      approvalStatus: 'APPROVED',
      isOnline: true,
      user: { role: 'WORKER', status: 'ACTIVE' },
    },
    select: { id: true },
  });
  if (!recipients.length) return;
  return prisma.workerNotification.createMany({
    data: recipients.map((worker) => ({
      workerId: worker.id,
      eventKey: `offer:${orderData.id}`,
      category: 'JOB',
      type: 'NEW_ORDER',
      title: 'Có công việc mới gần bạn',
      body: `${orderData.service?.name || 'Dịch vụ tại nhà'} · #${String(orderData.id).slice(-6).toUpperCase()}. Mở danh sách việc để kiểm tra và nhận đơn.`.slice(
        0,
        1000,
      ),
      target: 'AVAILABLE_JOBS',
      targetId: orderData.id,
    })),
    skipDuplicates: true,
  });
}

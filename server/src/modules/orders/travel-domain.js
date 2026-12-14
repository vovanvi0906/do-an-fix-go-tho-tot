import { BadRequestException } from '@nestjs/common';
export const TRAVELLING = ['WORKER_EN_ROUTE', 'WORKER_ARRIVING'];
export function distanceMeters(a, b) {
  const rad = Math.PI / 180;
  const q =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, q)));
}
export function validateTravelPoint(point, now = Date.now()) {
  if (
    ![point?.lat, point?.lng, point?.accuracy, point?.capturedAt].every(
      Number.isFinite,
    ) ||
    Math.abs(point.lat) > 90 ||
    Math.abs(point.lng) > 180 ||
    point.accuracy < 0 ||
    point.accuracy > 100 ||
    point.capturedAt < now - 120000 ||
    point.capturedAt > now + 30000
  )
    throw new BadRequestException(
      'GPS không hợp lệ, độ chính xác kém hoặc đã quá cũ. Vui lòng lấy lại vị trí.',
    );
}
export async function assertArrival(tx, order, note) {
  const point = await tx.orderTravelLocation.findFirst({
    where: { orderId: order.id, workerId: order.workerId },
    orderBy: { capturedAt: 'desc' },
  });
  const fresh =
    point &&
    Date.now() - new Date(point.capturedAt).getTime() <= 90000 &&
    point.accuracy <= 100;
  if (fresh && distanceMeters(point, order) <= 200) return;
  if (
    typeof note === 'string' &&
    note.startsWith('[ARRIVAL_OVERRIDE] ') &&
    note.slice(19).trim().length >= 10 &&
    note.length <= 500
  )
    return;
  throw new BadRequestException(
    'Chưa xác nhận bạn ở trong phạm vi 200 m của khách. Hãy cập nhật GPS hoặc nhập lý do xác nhận đến nơi.',
  );
}

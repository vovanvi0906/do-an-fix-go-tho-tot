import {
  Injectable,
  Dependencies,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { TRAVELLING, validateTravelPoint } from './travel-domain';

@Injectable()
@Dependencies(PrismaService)
export class OrderTravelService {
  constructor(prisma) {
    this.prisma = prisma;
  }
  async access(db, userId, orderId) {
    const actor = await db.user.findUnique({
      where: { id: userId },
      include: { workerProfile: true },
    });
    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('ORDER_NOT_FOUND');
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      !(
        actor.role === 'ADMIN' ||
        (actor.role === 'CUSTOMER' && order.customerId === actor.id) ||
        (actor.role === 'WORKER' && actor.workerProfile?.id === order.workerId)
      )
    )
      throw new ForbiddenException('ORDER_ACCESS_DENIED');
    return { actor, order };
  }
  async record(userId, orderId, point) {
    validateTravelPoint(point);
    return this.prisma.$transaction(async (tx) => {
      const worker = await tx.workerProfile.findUnique({ where: { userId } });
      if (!worker) throw new ForbiddenException('WORKER_REQUIRED');
      // Same lock order as state transitions; arrival/cancellation cannot race a GPS write.
      await tx.$queryRaw`SELECT id FROM worker_profiles WHERE id = ${worker.id} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM orders WHERE id = ${orderId} FOR UPDATE`;
      const { actor, order } = await this.access(tx, userId, orderId);
      if (actor.role !== 'WORKER' || order.workerId !== worker.id)
        throw new ForbiddenException('WORKER_REQUIRED');
      if (!TRAVELLING.includes(order.status))
        throw new ConflictException('GPS_STAGE_NOT_ALLOWED');
      const latest = await tx.orderTravelLocation.findFirst({
        where: { orderId, workerId: worker.id },
        orderBy: { capturedAt: 'desc' },
      });
      if (latest && point.capturedAt <= latest.capturedAt.getTime())
        return { accepted: false, reason: 'OUT_OF_ORDER', point: latest };
      if (latest && Date.now() - latest.receivedAt.getTime() < 3000)
        return { accepted: false, reason: 'THROTTLED', point: latest };
      const saved = await tx.orderTravelLocation.create({
        data: {
          orderId,
          workerId: worker.id,
          lat: point.lat,
          lng: point.lng,
          accuracy: point.accuracy,
          capturedAt: new Date(point.capturedAt),
        },
      });
      await tx.workerProfile.update({
        where: { id: worker.id },
        data: { currentLat: point.lat, currentLng: point.lng },
      });
      return { accepted: true, point: saved };
    });
  }
  async snapshot(userId, orderId) {
    const { order } = await this.access(this.prisma, userId, orderId);
    // Bound the response; order-scoped history never includes availability GPS.
    const history = await this.prisma.orderTravelLocation.findMany({
      where: { orderId, workerId: order.workerId || '' },
      orderBy: { capturedAt: 'desc' },
      take: 1000,
    });
    return {
      orderId,
      status: order.status,
      travelMode: order.travelMode,
      destination: { lat: order.lat, lng: order.lng },
      latest: history[0] || null,
      history: history.reverse(),
      serverTime: new Date().toISOString(),
    };
  }
}

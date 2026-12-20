import { socketOptions } from '../../../config/production.config';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Dependencies, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { RedisService } from '../../../infrastructure/redis/redis.service';

export const FACE_REVIEW_EVENT = 'face-review:changed';
const CHANNEL = 'face:review:changed';
const ROOM = 'admin_face_reviews';
const ACTIONS = ['SUBMITTED', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'EXPIRED'];

// An invalidation channel only: images, document details and embeddings never enter sockets.
@WebSocketGateway({ namespace: '/face-reviews', ...socketOptions() })
@Injectable()
@Dependencies(PrismaService, RedisService)
export class FaceReviewGateway {
  @WebSocketServer() server;
  constructor(prisma, redis) {
    this.prisma = prisma; this.redis = redis;
    this.instanceId = randomUUID();
    this.logger = new Logger(FaceReviewGateway.name);
  }
  afterInit(server) {
    server.use(async (client, next) => {
      try {
        const token = String(client.handshake?.auth?.token || '').replace(/^Bearer /i, '');
        const payload = new JwtService({ secret: process.env.JWT_SECRET || 'super-secret' }).verify(token);
        if (payload.type === 'refresh' || !payload.sub || !Number.isFinite(payload.exp)) throw new Error();
        const actor = await this.prisma.user.findUnique({ where: { id: payload.sub } });
        if (actor?.role !== 'ADMIN' || actor.status !== 'ACTIVE') throw new Error();
        client.data = { ...client.data, expiresAt: payload.exp * 1000 };
        next();
      } catch { next(new Error('ACTIVE_ADMIN_REQUIRED')); }
    });
    try {
      this.subscriber = this.redis.getClient().duplicate();
      this.subscriber.on('error', () => this.logger.warn('Face review Redis connection unavailable'));
      this.subscriber.on('message', (channel, message) => {
        if (channel !== CHANNEL) return;
        try { const payload = JSON.parse(message); if (payload.origin !== this.instanceId) this.broadcast(payload); } catch { /* Ignore malformed internal messages. */ }
      });
      void this.subscriber.subscribe(CHANNEL).catch(() => this.logger.warn('Face review subscriber unavailable'));
    } catch { this.logger.warn('Face review subscriber unavailable'); }
  }
  handleConnection(client) {
    if (!client.data?.expiresAt || client.data.expiresAt <= Date.now()) { client.disconnect(true); return; }
    client.join(ROOM);
    client.faceReviewExpiry = setTimeout(() => client.disconnect(true), Math.min(2147483647, client.data.expiresAt - Date.now()));
    client.faceReviewExpiry.unref?.();
  }
  handleDisconnect(client) { clearTimeout(client.faceReviewExpiry); }
  broadcast(payload) {
    if (!payload || typeof payload.workerId !== 'string' || !ACTIONS.includes(payload.action) || typeof payload.eventId !== 'string') return;
    // Rebuild the payload instead of forwarding arbitrary Redis data.
    try {
      this.server?.to(ROOM).emit(FACE_REVIEW_EVENT, {
        workerId: payload.workerId, action: payload.action, eventId: payload.eventId, at: payload.at,
      });
    } catch { this.logger.warn('Face review socket unavailable; clients will resync'); }
  }
  changed(workerId, action) {
    if (!workerId || !ACTIONS.includes(action)) return;
    const payload = { workerId, action, eventId: randomUUID(), at: new Date().toISOString(), origin: this.instanceId };
    this.broadcast(payload);
    try {
      const client = this.redis.getClient();
      if (client.status && client.status !== 'ready') return;
      void client.publish(CHANNEL, JSON.stringify(payload)).catch(() => this.logger.warn('Face review Redis delivery unavailable; clients will resync'));
    } catch { /* Local delivery already succeeded. */ }
  }
  async onModuleDestroy() { if (this.subscriber) await this.subscriber.quit(); }
}

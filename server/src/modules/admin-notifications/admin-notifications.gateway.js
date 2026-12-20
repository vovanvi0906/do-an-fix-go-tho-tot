import { socketOptions } from '../../config/production.config';
import { Dependencies } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../infrastructure/database/prisma.service';
@WebSocketGateway({ namespace: '/admin-notifications', ...socketOptions() })
@Dependencies(JwtService, PrismaService)
export class AdminNotificationsGateway {
  @WebSocketServer() server;
  constructor(jwt, prisma) { this.jwt = jwt; this.prisma = prisma; }
  async handleConnection(client) {
    try {
      const raw = client.handshake.auth?.token;
      if (typeof raw !== 'string') throw Error('TOKEN_REQUIRED');
      const payload = await this.jwt.verifyAsync(raw.replace(/^Bearer\s+/i, ''));
      if (payload.type === 'refresh' || typeof payload.sub !== 'string') throw Error('ACCESS_TOKEN_REQUIRED');
      const user = await this.prisma.user.findUnique({ where: { id: payload.sub }, select: { role: true, status: true } });
      if (user?.role !== 'ADMIN' || user.status !== 'ACTIVE') throw Error('ADMIN_REQUIRED');
      client.data.adminId = payload.sub; client.data.expiresAt = payload.exp ? payload.exp * 1000 : 0;
      await client.join('admins');
      client.emit('admin:ready');
    } catch { client.disconnect(true); }
  }
  async broadcast(throughSequence) {
    if (!this.server) return false;
    const clients = [...this.server.sockets.values()].filter(client => client.data.adminId);
    if (clients.length) {
      const active = await this.prisma.user.findMany({ where: { id: { in: clients.map(c => c.data.adminId) }, role: 'ADMIN', status: 'ACTIVE' }, select: { id: true } });
      const ids = new Set(active.map(user => user.id));
      for (const client of clients) if (!ids.has(client.data.adminId) || (client.data.expiresAt && client.data.expiresAt <= Date.now())) client.disconnect(true);
    }
    this.server.to('admins').emit('admin:changes', { throughSequence });
    return true;
  }
}

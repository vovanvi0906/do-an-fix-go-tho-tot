import { Dependencies, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AdminNotificationsGateway } from './admin-notifications.gateway';
@Injectable()
@Dependencies(PrismaService, AdminNotificationsGateway)
export class AdminNotificationsDispatcher {
  constructor(prisma, gateway) { this.prisma = prisma; this.gateway = gateway; this.busy = false; this.logger = new Logger('AdminNotifications'); }
  onModuleInit() { this.timer = setInterval(() => { void this.flush(); }, 1000); this.timer.unref?.(); }
  onModuleDestroy() { clearInterval(this.timer); }
  async flush() {
    if (this.busy) return;
    this.busy = true;
    try {
      const rows = await this.prisma.adminNotification.findMany({ where: { broadcastAt: null }, orderBy: { sequence: 'asc' }, take: 500, select: { id: true, sequence: true } });
      if (!rows.length || !await this.gateway.broadcast(rows[rows.length - 1].sequence.toString())) return;
      await this.prisma.adminNotification.updateMany({ where: { id: { in: rows.map(row => row.id) }, broadcastAt: null }, data: { broadcastAt: new Date() } });
      this.warned = false;
    } catch { if (!this.warned) this.logger.warn('Chưa gửi được tín hiệu thông báo; sẽ tự thử lại.'); this.warned = true; }
    finally { this.busy = false; }
  }
}

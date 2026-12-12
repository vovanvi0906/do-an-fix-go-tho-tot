import { BadRequestException, Dependencies, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const sequence = input => {
  if (typeof input !== 'string' || !/^[0-9]{1,19}$/.test(input) || BigInt(input) > 9223372036854775807n)
    throw new BadRequestException('Mốc thông báo không hợp lệ.');
  return BigInt(input);
};
@Injectable()
@Dependencies(PrismaService)
export class AdminNotificationsService {
  constructor(prisma) { this.prisma = prisma; }
  async assertAdmin(adminId) {
    const actor = await this.prisma.user.findUnique({ where: { id: adminId }, select: { role: true, status: true } });
    if (actor?.role !== 'ADMIN' || actor.status !== 'ACTIVE') throw new ForbiddenException('Chỉ quản trị viên đang hoạt động được xem thông báo.');
  }
  async list(adminId, query = {}) {
    await this.assertAdmin(adminId);
    const limit = Math.max(1, Math.min(50, Number.parseInt(query.limit, 10) || 20));
    const before = query.before ? sequence(query.before) : null;
    return this.prisma.$transaction(async tx => {
      const [rows, groups, latest] = await Promise.all([
        tx.adminNotification.findMany({ where: { ...(before !== null ? { sequence: { lt: before } } : {}) },
          include: { reads: { where: { adminId }, select: { readAt: true } } }, orderBy: { sequence: 'desc' }, take: limit + 1 }),
        tx.adminNotification.groupBy({ by: ['section'], where: { reads: { none: { adminId } } }, _count: { id: true } }),
        tx.adminNotification.aggregate({ _max: { sequence: true } }),
      ]);
      const items = rows.slice(0, limit).map(row => ({ id: row.id, sequence: row.sequence.toString(), section: row.section,
        title: row.title, body: row.body, href: `/admin/${row.section}`, createdAt: row.createdAt, read: row.reads.length > 0 }));
      const bySection = Object.fromEntries(groups.map(row => [row.section, row._count.id]));
      return { items, bySection, unreadCount: groups.reduce((sum, row) => sum + row._count.id, 0),
        throughSequence: (latest._max.sequence || 0n).toString(), hasMore: rows.length > limit,
        nextBefore: items.length ? items[items.length - 1].sequence : null };
    }, { isolationLevel: 'RepeatableRead' });
  }
  async markOne(adminId, id) {
    await this.assertAdmin(adminId);
    if (!await this.prisma.adminNotification.findUnique({ where: { id }, select: { id: true } })) throw new NotFoundException('Không tìm thấy thông báo.');
    return this.prisma.adminNotificationRead.upsert({ where: { adminId_notificationId: { adminId, notificationId: id } },
      create: { adminId, notificationId: id }, update: {} });
  }
  async markSeen(adminId, input) {
    await this.assertAdmin(adminId);
    const through = sequence(input.throughSequence);
    // Insert receipts only for rows visible NOW. A late-committing transaction remains unread,
    // even when its sequence was allocated before the supplied watermark.
    const count = await this.prisma.$executeRaw(Prisma.sql`
      INSERT INTO admin_notification_reads ("adminId","notificationId","readAt")
      SELECT ${adminId}, n.id, CURRENT_TIMESTAMP FROM admin_notifications n
      WHERE n.sequence <= ${through} ${input.section ? Prisma.sql`AND n.section = ${input.section}` : Prisma.empty}
      ON CONFLICT ("adminId","notificationId") DO NOTHING`);
    return { markedCount: count };
  }
}

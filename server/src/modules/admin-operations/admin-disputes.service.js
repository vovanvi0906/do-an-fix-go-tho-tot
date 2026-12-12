import { BadRequestException, Dependencies, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { parseDateRange, parsePage } from './admin-finance.helpers';
import { DISPUTE_WORKFLOW_MAP, formatDisputeRow, resolveDisputeStage } from './admin-disputes.helpers';

const DISPUTE_INCLUDE = {
  requester: { select: { id: true, name: true, phone: true, email: true } },
  assignedAdmin: { select: { id: true, name: true } },
  order: {
    select: {
      id: true, status: true, estimatedPrice: true, finalPrice: true, totalPrice: true,
      worker: { select: { id: true, fullName: true } }, service: { select: { id: true, name: true } },
    },
  },
};

@Injectable()
@Dependencies(PrismaService)
export class AdminDisputesService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async summary() {
    const [tickets, unlinkedOrders] = await Promise.all([
      this.prisma.supportTicket.findMany({ where: { category: 'DISPUTE' }, select: { id: true, status: true, technicalContext: true, createdAt: true } }),
      this.prisma.order.count({ where: { status: 'DISPUTED', supportTickets: { none: { category: 'DISPUTE' } } } }),
    ]);
    const counts = { total: tickets.length, OPEN: 0, IN_REVIEW: 0, WAITING_RESPONSE: 0, RESOLVED: 0, CLOSED: 0, OVERDUE: 0, unlinkedOrders };
    const nowMs = Date.now();
    for (const t of tickets) {
      const stage = resolveDisputeStage(t);
      if (counts[stage] !== undefined) counts[stage] += 1;
      if (['OPEN', 'IN_REVIEW', 'WAITING_RESPONSE'].includes(stage) && nowMs - new Date(t.createdAt).getTime() > 86400000) counts.OVERDUE += 1;
    }
    return counts;
  }

  async list(query = {}) {
    const { page, limit, skip } = parsePage(query);
    const { startDate, endDate } = parseDateRange(query);
    const where = { category: 'DISPUTE' };
    if (startDate) where.createdAt = { gte: startDate, lte: endDate };
    if (query.assignedAdminId && query.assignedAdminId !== 'ALL') where.assignedAdminId = query.assignedAdminId === 'UNASSIGNED' ? null : query.assignedAdminId;
    if (query.stage && DISPUTE_WORKFLOW_MAP[query.stage]) where.status = DISPUTE_WORKFLOW_MAP[query.stage].dbStatus;
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { ticketCode: { contains: q, mode: 'insensitive' } }, { subject: { contains: q, mode: 'insensitive' } },
        { orderId: { contains: q, mode: 'insensitive' } }, { requester: { name: { contains: q, mode: 'insensitive' } } },
        { order: { worker: { fullName: { contains: q, mode: 'insensitive' } } } },
      ];
    }
    const [rows, unlinkedOrders, assignees] = await Promise.all([
      this.prisma.supportTicket.findMany({ where, include: DISPUTE_INCLUDE, orderBy: { lastActivityAt: 'desc' } }),
      this.prisma.order.findMany({
        where: { status: 'DISPUTED', supportTickets: { none: { category: 'DISPUTE' } } },
        select: { id: true, note: true, estimatedPrice: true, finalPrice: true, createdAt: true, customer: { select: { id: true, name: true, phone: true } }, worker: { select: { id: true, fullName: true } }, service: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.findMany({ where: { role: 'ADMIN', status: 'ACTIVE' }, select: { id: true, name: true } }),
    ]);
    const filtered = rows.map(formatDisputeRow).filter((r) => {
      if (query.stage && query.stage !== 'ALL' && r.stage !== query.stage) return false;
      if (query.priority && query.priority !== 'ALL' && r.priority !== query.priority) return false;
      if (query.disputeType && query.disputeType !== 'ALL' && r.disputeType !== query.disputeType) return false;
      return true;
    });
    const total = filtered.length;
    return { data: filtered.slice(skip, skip + limit), pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }, unlinkedOrders, assignees };
  }

  async detail(id) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id },
      include: {
        ...DISPUTE_INCLUDE,
        order: {
          include: {
            customer: { select: { id: true, name: true, phone: true, email: true } },
            worker: { include: { user: { select: { phone: true, email: true } } } },
            service: { include: { category: true } }, payment: true, commissionRecord: true, images: true,
            statusHistory: { orderBy: { createdAt: 'asc' } },
          },
        },
        messages: { include: { sender: { select: { id: true, name: true, role: true } } }, orderBy: { createdAt: 'asc' } },
        attachments: true,
        histories: { include: { actor: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!ticket) throw new NotFoundException('Không tìm thấy hồ sơ khiếu nại.');
    return { ...formatDisputeRow(ticket), technicalContext: ticket.technicalContext || {}, internalNotes: ticket.technicalContext?.internalNotes || [], orderDetail: ticket.order, messages: ticket.messages, attachments: ticket.attachments, histories: ticket.histories };
  }

  async createFromOrder(adminUser, orderId) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: { service: true, supportTickets: { where: { category: 'DISPUTE' }, take: 1 } } });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    if (order.supportTickets.length) return this.detail(order.supportTickets[0].id);
    if (order.status !== 'DISPUTED') throw new BadRequestException('Chỉ tạo hồ sơ từ đơn ở trạng thái DISPUTED.');
    const ticketCode = `KN${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${randomUUID().slice(0, 5).toUpperCase()}`;
    const created = await this.prisma.supportTicket.create({
      data: {
        ticketCode, requesterId: order.customerId, requesterRole: 'CUSTOMER', orderId: order.id, category: 'DISPUTE',
        subject: `Tranh chấp đơn #${order.id.slice(0, 8)} (${order.service?.name || 'Dịch vụ'})`,
        description: order.note || 'Đơn hàng được chuyển sang trạng thái tranh chấp bởi khách hàng.',
        status: 'OPEN', assignedAdminId: adminUser.id, clientRequestId: `dispute-order-${order.id}`,
        technicalContext: { disputeType: 'OTHER', priority: 'HIGH', internalNotes: [] },
        histories: { create: { action: 'CREATED', fromStatus: null, toStatus: 'OPEN', actorId: adminUser.id, note: 'Tạo hồ sơ từ đơn tranh chấp' } },
      },
    });
    return this.detail(created.id);
  }
}

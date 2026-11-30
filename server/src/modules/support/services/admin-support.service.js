import { Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import {
  AdminListSupportTicketsDto,
  ListMessagesDto,
} from '../dto/list-support-tickets.dto';
import { SUPPORT_STATUSES } from '../domain/support.constants';
import { adminTicketView, messageView } from '../domain/support-presenter';
import { ADMIN_LIST_INCLUDE, adminWhere } from '../domain/admin-ticket-filter';
import { pageInfo, paginate } from '../domain/paginate';
import { validateInput } from '../domain/validate-input';
import { SupportTicketsRepository } from './support-tickets.repository';
import { SupportAttachmentsService } from './support-attachments.service';

@Injectable()
@Dependencies(
  PrismaService,
  SupportTicketsRepository,
  SupportAttachmentsService,
)
export class AdminSupportService {
  constructor(prisma, repo, attachments) {
    Object.assign(this, { prisma, repo, attachments });
  }

  // Stats use the same filters minus status, over the whole dataset (not the current page).
  async list(adminUser, query) {
    const dto = validateInput(AdminListSupportTicketsDto, query);
    const { page, limit, skip } = paginate(dto);
    const base = adminWhere(dto, adminUser.id);
    const where =
      dto.status && dto.status !== 'ALL'
        ? { ...base, status: dto.status }
        : base;
    const orderBy = [
      { [dto.sortBy || 'lastActivityAt']: dto.sortOrder || 'desc' },
      { id: 'desc' },
    ];
    const [rows, total, grouped] = await this.prisma.$transaction([
      this.prisma.supportTicket.findMany({
        where,
        include: ADMIN_LIST_INCLUDE,
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.supportTicket.count({ where }),
      this.prisma.supportTicket.groupBy({
        by: ['status'],
        where: base,
        _count: { _all: true },
        orderBy: { status: 'asc' },
      }),
    ]);
    const stats = Object.fromEntries(SUPPORT_STATUSES.map((s) => [s, 0]));
    grouped.forEach((g) => {
      stats[g.status] = g._count._all;
    });
    return {
      data: rows.map((t) => adminTicketView(t)),
      pagination: pageInfo(page, limit, total),
      stats,
    };
  }

  async detail(id) {
    const ticket = await this.repo.findForAdmin(id);
    const messages = await this.repo.messages(id);
    return {
      ticket: adminTicketView(ticket, this.attachments.signer()),
      messages: messages.map((m) => messageView(m, null, true)),
    };
  }

  async messages(adminUser, id, query) {
    const dto = validateInput(ListMessagesDto, query);
    await this.repo.findForAdmin(id);
    const rows = await this.repo.messages(id, dto.after);
    return { data: rows.map((m) => messageView(m, adminUser.id, true)) };
  }

  async assignees() {
    const admins = await this.prisma.user.findMany({
      where: { role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true, name: true, email: true },
      orderBy: { name: 'asc' },
      take: 100,
    });
    return { data: admins };
  }
}

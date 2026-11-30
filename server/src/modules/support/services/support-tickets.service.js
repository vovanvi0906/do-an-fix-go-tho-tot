import { Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import {
  ListMessagesDto,
  ListSupportTicketsDto,
} from '../dto/list-support-tickets.dto';
import { messageView, requesterTicketView } from '../domain/support-presenter';
import { assertRequester } from '../domain/assert-requester';
import { pageInfo, paginate } from '../domain/paginate';
import { validateInput } from '../domain/validate-input';
import {
  REQUESTER_INCLUDE,
  SupportTicketsRepository,
} from './support-tickets.repository';
import { SupportAttachmentsService } from './support-attachments.service';

// Requester-side reads. Every query is scoped by the authenticated user id.
@Injectable()
@Dependencies(
  PrismaService,
  SupportTicketsRepository,
  SupportAttachmentsService,
)
export class SupportTicketsService {
  constructor(prisma, repo, attachments) {
    Object.assign(this, { prisma, repo, attachments });
  }

  async list(user, query) {
    assertRequester(user);
    const dto = validateInput(ListSupportTicketsDto, query);
    const { page, limit, skip } = paginate(dto);
    const status =
      dto.status && dto.status !== 'ALL' ? { status: dto.status } : {};
    const where = { requesterId: user.id, ...status };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.supportTicket.findMany({
        where,
        include: { order: REQUESTER_INCLUDE.order },
        orderBy: [{ lastActivityAt: 'desc' }, { id: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.supportTicket.count({ where }),
    ]);
    return {
      data: rows.map((t) => requesterTicketView(t)),
      pagination: pageInfo(page, limit, total),
    };
  }

  async detail(user, id) {
    assertRequester(user);
    const ticket = await this.repo.findForRequester(id, user.id);
    const messages = await this.repo.messages(id);
    return {
      ticket: requesterTicketView(ticket, this.attachments.signer()),
      messages: messages.map((m) => messageView(m, user.id)),
    };
  }

  async messages(user, id, query) {
    assertRequester(user);
    const dto = validateInput(ListMessagesDto, query);
    await this.repo.findForRequester(id, user.id, {});
    const rows = await this.repo.messages(id, dto.after);
    return { data: rows.map((m) => messageView(m, user.id)) };
  }

  async markRead(user, id) {
    assertRequester(user);
    await this.repo.findForRequester(id, user.id, {});
    await this.prisma.supportTicket.updateMany({
      where: { id, requesterId: user.id },
      data: { requesterReadAt: new Date() },
    });
    return { success: true };
  }
}

import { ConflictException, Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { SUPPORT_EVENTS } from '../domain/support.constants';
import { requesterTicketView } from '../domain/support-presenter';
import { assertRequester } from '../domain/assert-requester';
import { guardedTicketUpdate } from '../domain/guarded-ticket-update';
import { SupportTicketsRepository } from './support-tickets.repository';
import { SupportAttachmentsService } from './support-attachments.service';
import { SupportNotifierService } from './support-notifier.service';

// Requester confirms a RESOLVED ticket → CLOSED. Replays on a CLOSED ticket are no-ops.
@Injectable()
@Dependencies(
  PrismaService,
  SupportTicketsRepository,
  SupportAttachmentsService,
  SupportNotifierService,
)
export class SupportTicketCloseService {
  constructor(prisma, repo, attachments, notifier) {
    Object.assign(this, { prisma, repo, attachments, notifier });
  }

  async close(user, id) {
    assertRequester(user);
    await this.repo.findForRequester(id, user.id, {});
    const now = new Date();
    const changed = await guardedTicketUpdate(this.prisma, {
      where: { id, requesterId: user.id, status: 'RESOLVED' },
      data: {
        status: 'CLOSED',
        closedAt: now,
        lastActivityAt: now,
        requesterReadAt: now,
      },
      history: {
        ticketId: id,
        action: 'STATUS_CHANGED',
        fromStatus: 'RESOLVED',
        toStatus: 'CLOSED',
        actorId: user.id,
        note: 'Người gửi xác nhận đã giải quyết',
      },
    });
    const ticket = await this.repo.findForRequester(id, user.id);
    if (!changed && ticket.status !== 'CLOSED') {
      throw new ConflictException({
        code: 'SUPPORT_CLOSE_NOT_ALLOWED',
        message: 'Chỉ có thể đóng yêu cầu đã được giải quyết',
      });
    }
    if (changed)
      this.notifier.toStaff(
        SUPPORT_EVENTS.STATUS_UPDATED,
        ticket,
        `closed:${id}`,
      );
    return { ticket: requesterTicketView(ticket, this.attachments.signer()) };
  }
}

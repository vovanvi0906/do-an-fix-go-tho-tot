import { ConflictException, Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { CreateSupportMessageDto } from '../dto/create-support-message.dto';
import { SUPPORT_EVENTS } from '../domain/support.constants';
import { REPLYABLE_STATUSES } from '../domain/support-ticket-fsm';
import { messageView } from '../domain/support-presenter';
import { isUniqueViolation, validateInput } from '../domain/validate-input';
import { SupportTicketsRepository } from './support-tickets.repository';
import { SupportNotifierService } from './support-notifier.service';
import { assertRequester } from '../domain/assert-requester';

const CLOSED = {
  code: 'SUPPORT_TICKET_CLOSED',
  message: 'Yêu cầu đã đóng, không thể gửi thêm phản hồi',
};

@Injectable()
@Dependencies(PrismaService, SupportTicketsRepository, SupportNotifierService)
export class SupportMessagesService {
  constructor(prisma, repo, notifier) {
    Object.assign(this, { prisma, repo, notifier });
  }

  loadTicket(user, ticketId, staff) {
    if (staff) return this.repo.findBasic(ticketId);
    assertRequester(user);
    return this.repo.findForRequester(ticketId, user.id, {});
  }

  async add(user, ticketId, body, { staff = false } = {}) {
    const dto = validateInput(CreateSupportMessageDto, body);
    const ticket = await this.loadTicket(user, ticketId, staff);
    const replay = await this.findReplay(
      user.id,
      dto.clientRequestId,
      ticketId,
    );
    if (replay)
      return { duplicate: true, message: messageView(replay, user.id, staff) };
    let message;
    try {
      message = await this.persist(user, ticket, dto, staff);
    } catch (error) {
      const again =
        isUniqueViolation(error, 'clientRequestId') &&
        (await this.findReplay(user.id, dto.clientRequestId, ticketId));
      if (again)
        return { duplicate: true, message: messageView(again, user.id, staff) };
      throw error;
    }
    if (staff)
      this.notifier.toRequester(
        SUPPORT_EVENTS.REPLIED,
        ticket,
        `message:${message.id}`,
      );
    else
      this.notifier.toStaff(
        SUPPORT_EVENTS.REQUESTER_REPLIED,
        ticket,
        `message:${message.id}`,
      );
    return { duplicate: false, message: messageView(message, user.id, staff) };
  }

  async findReplay(senderId, clientRequestId, ticketId) {
    const existing = await this.prisma.supportMessage.findUnique({
      where: { senderId_clientRequestId: { senderId, clientRequestId } },
      include: { sender: { select: { id: true, name: true, role: true } } },
    });
    if (existing && existing.ticketId !== ticketId) {
      throw new ConflictException({
        code: 'SUPPORT_REQUEST_ID_REUSED',
        message: 'Mã chống gửi trùng đã được dùng cho yêu cầu khác',
      });
    }
    return existing;
  }

  // The status guard and the insert share one transaction, so a ticket closed
  // concurrently cannot receive a late reply.
  persist(user, ticket, dto, staff) {
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.supportTicket.updateMany({
        where: {
          id: ticket.id,
          status: { in: REPLYABLE_STATUSES },
        },
        data: staff
          ? { lastActivityAt: now, lastStaffActivityAt: now }
          : { lastActivityAt: now, requesterReadAt: now },
      });
      if (!count) throw new ConflictException(CLOSED);
      return tx.supportMessage.create({
        data: {
          ticketId: ticket.id,
          senderId: user.id,
          senderRole: user.role,
          body: dto.body,
          clientRequestId: dto.clientRequestId,
        },
        include: { sender: { select: { id: true, name: true, role: true } } },
      });
    });
  }
}

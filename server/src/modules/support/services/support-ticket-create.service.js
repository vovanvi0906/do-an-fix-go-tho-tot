import {
  Dependencies,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { CreateSupportTicketDto } from '../dto/create-support-ticket.dto';
import { SUPPORT_EVENTS, SUPPORT_LIMITS } from '../domain/support.constants';
import { requesterTicketView } from '../domain/support-presenter';
import { assertRequester } from '../domain/assert-requester';
import { ticketCreateData } from '../domain/ticket-create-data';
import { isUniqueViolation, validateInput } from '../domain/validate-input';
import {
  REQUESTER_INCLUDE,
  SupportTicketsRepository,
} from './support-tickets.repository';
import { SupportAttachmentsService } from './support-attachments.service';
import { SupportNotifierService } from './support-notifier.service';

const RATE_LIMITED = {
  code: 'SUPPORT_RATE_LIMITED',
  message: 'Bạn đã gửi quá nhiều yêu cầu trong 1 giờ. Vui lòng thử lại sau.',
};

@Injectable()
@Dependencies(
  PrismaService,
  SupportTicketsRepository,
  SupportAttachmentsService,
  SupportNotifierService,
)
export class SupportTicketCreateService {
  constructor(prisma, repo, attachments, notifier) {
    Object.assign(this, { prisma, repo, attachments, notifier });
  }

  // Order: validate → dedupe → rate limit → order ownership → file checks → upload → DB.
  async create(user, body, files = []) {
    assertRequester(user);
    const dto = validateInput(CreateSupportTicketDto, body);
    const existing = await this.findDuplicate(user.id, dto.clientRequestId);
    if (existing) return this.result(existing, true);
    await this.assertRateLimit(user.id);
    if (dto.orderId) await this.repo.assertOrderAccess(user, dto.orderId);
    this.attachments.validate(files);
    const uploaded = await this.attachments.uploadAll(files, user.id);
    let ticket;
    try {
      ticket = await this.persist(user, dto, uploaded);
    } catch (error) {
      await this.attachments.removeAll(uploaded); // no orphan files
      const duplicate =
        isUniqueViolation(error, 'clientRequestId') &&
        (await this.findDuplicate(user.id, dto.clientRequestId));
      if (duplicate) return this.result(duplicate, true);
      throw error;
    }
    this.notifier.toStaff(
      SUPPORT_EVENTS.CREATED,
      ticket,
      `created:${ticket.id}`,
    );
    return this.result(ticket, false);
  }

  findDuplicate(requesterId, clientRequestId) {
    return this.prisma.supportTicket.findUnique({
      where: { requesterId_clientRequestId: { requesterId, clientRequestId } },
      include: REQUESTER_INCLUDE,
    });
  }

  async assertRateLimit(requesterId) {
    const since = new Date(Date.now() - 60 * 60 * 1000);
    const recent = await this.prisma.supportTicket.count({
      where: { requesterId, createdAt: { gte: since } },
    });
    if (recent >= SUPPORT_LIMITS.ticketsPerHour)
      throw new HttpException(RATE_LIMITED, HttpStatus.TOO_MANY_REQUESTS);
  }

  async persist(user, dto, uploaded, attempt = 0) {
    try {
      return await this.prisma.supportTicket.create({
        data: ticketCreateData(user, dto, uploaded),
        include: REQUESTER_INCLUDE,
      });
    } catch (error) {
      if (isUniqueViolation(error, 'ticketCode') && attempt < 3)
        return this.persist(user, dto, uploaded, attempt + 1);
      throw error;
    }
  }

  result(ticket, duplicate) {
    return {
      duplicate,
      ticket: requesterTicketView(ticket, this.attachments.signer()),
    };
  }
}

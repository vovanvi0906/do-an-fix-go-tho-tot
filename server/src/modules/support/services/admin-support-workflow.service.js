import {
  BadRequestException,
  ConflictException,
  Dependencies,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import {
  AssignSupportTicketDto,
  UpdateSupportStatusDto,
} from '../dto/admin-support-actions.dto';
import { SUPPORT_EVENTS } from '../domain/support.constants';
import {
  assertSupportTransition,
  transitionData,
} from '../domain/support-ticket-fsm';
import { guardedTicketUpdate } from '../domain/guarded-ticket-update';
import { validateInput } from '../domain/validate-input';
import { SupportTicketsRepository } from './support-tickets.repository';
import { SupportNotifierService } from './support-notifier.service';
import { AdminSupportService } from './admin-support.service';

const STALE = {
  code: 'SUPPORT_TICKET_STALE',
  message: 'Yêu cầu vừa được cập nhật bởi người khác. Vui lòng tải lại.',
};
const CLOSED = { code: 'SUPPORT_TICKET_CLOSED', message: 'Yêu cầu đã đóng' };
const BAD_ASSIGNEE = {
  code: 'SUPPORT_ASSIGNEE_INVALID',
  message: 'Người phụ trách phải là quản trị viên đang hoạt động',
};

// Only touches support_* rows: never Order, Payment or FaceID state.
@Injectable()
@Dependencies(
  PrismaService,
  SupportTicketsRepository,
  SupportNotifierService,
  AdminSupportService,
)
export class AdminSupportWorkflowService {
  constructor(prisma, repo, notifier, admin) {
    Object.assign(this, { prisma, repo, notifier, admin });
  }

  assertVersion(ticket, expectedVersion) {
    if (expectedVersion != null && expectedVersion !== ticket.version)
      throw new ConflictException(STALE);
  }

  async updateStatus(adminUser, id, body) {
    const dto = validateInput(UpdateSupportStatusDto, body);
    const current = await this.repo.findForAdmin(id);
    if (current.status === dto.status) return this.admin.detail(id); // replay: no history/notification
    this.assertVersion(current, dto.expectedVersion);
    assertSupportTransition(current.status, dto.status, dto.note);
    const data = transitionData(current.status, dto.status, dto.note || '');
    if (dto.status === 'IN_PROGRESS' && !current.assignedAdminId)
      data.assignedAdminId = adminUser.id;
    await guardedTicketUpdate(this.prisma, {
      where: { id, status: current.status, version: current.version },
      data,
      history: {
        ticketId: id,
        action: 'STATUS_CHANGED',
        fromStatus: current.status,
        toStatus: dto.status,
        actorId: adminUser.id,
        note: dto.note || null,
      },
      conflict: new ConflictException(STALE),
    });
    const result = await this.admin.detail(id);
    this.notifier.toRequester(
      SUPPORT_EVENTS.STATUS_UPDATED,
      result.ticket,
      `status:${id}:${result.ticket.version}`,
    );
    return result;
  }

  async assign(adminUser, id, body) {
    const dto = validateInput(AssignSupportTicketDto, body);
    const adminId = dto.adminId ?? null;
    const current = await this.repo.findForAdmin(id);
    if (current.assignedAdminId === adminId) return this.admin.detail(id);
    if (current.status === 'CLOSED') throw new ConflictException(CLOSED);
    this.assertVersion(current, dto.expectedVersion);
    const target = adminId
      ? await this.prisma.user.findFirst({
          where: { id: adminId, role: 'ADMIN', status: 'ACTIVE' },
        })
      : null;
    if (adminId && !target) throw new BadRequestException(BAD_ASSIGNEE);
    await guardedTicketUpdate(this.prisma, {
      where: { id, version: current.version },
      data: { assignedAdminId: adminId },
      history: {
        ticketId: id,
        action: 'ASSIGNED',
        actorId: adminUser.id,
        note: target
          ? `Phân công cho ${target.name || 'quản trị viên'}`
          : 'Bỏ phân công',
      },
      conflict: new ConflictException(STALE),
    });
    const result = await this.admin.detail(id);
    this.notifier.toStaff(
      SUPPORT_EVENTS.ASSIGNED,
      result.ticket,
      `assign:${id}:${result.ticket.version}`,
    );
    return result;
  }
}

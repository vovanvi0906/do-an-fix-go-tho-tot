import { BadRequestException, ConflictException, Dependencies, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { DISPUTE_CLASSIFICATIONS, DISPUTE_PRIORITIES, DISPUTE_WORKFLOW_MAP } from './admin-disputes.helpers';
import { AdminDisputesService } from './admin-disputes.service';

@Injectable()
@Dependencies(PrismaService, AdminDisputesService)
export class AdminDisputesWorkflowService {
  constructor(prisma, disputes) {
    this.prisma = prisma;
    this.disputes = disputes;
  }

  async updateWorkflow(adminUser, id, body = {}) {
    const existing = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy hồ sơ khiếu nại.');
    if (body.expectedVersion !== undefined && Number(body.expectedVersion) !== existing.version) {
      throw new ConflictException('Hồ sơ vừa được cập nhật bởi quản trị viên khác. Vui lòng tải lại.');
    }

    const ctx = { ...(existing.technicalContext || {}) };
    if (body.disputeType && DISPUTE_CLASSIFICATIONS.includes(body.disputeType)) ctx.disputeType = body.disputeType;
    if (body.priority && DISPUTE_PRIORITIES.includes(body.priority)) ctx.priority = body.priority;
    if (body.internalNote?.trim()) {
      const notes = Array.isArray(ctx.internalNotes) ? ctx.internalNotes : [];
      notes.unshift({ id: randomUUID(), text: body.internalNote.trim(), actorName: adminUser.name || 'Admin', createdAt: new Date().toISOString() });
      ctx.internalNotes = notes.slice(0, 50);
    }

    const data = { technicalContext: ctx, version: { increment: 1 }, lastStaffActivityAt: new Date() };
    let nextStatus = existing.status;
    let actionType = null;

    if (body.stage) {
      const target = DISPUTE_WORKFLOW_MAP[body.stage];
      if (!target) throw new BadRequestException('Trạng thái workflow khiếu nại không hợp lệ.');
      if (['RESOLVED', 'CLOSED'].includes(body.stage) && !body.resolutionNote?.trim() && !existing.resolutionNote) {
        throw new BadRequestException('Cần nhập kết quả giải quyết khi đóng/hoàn tất khiếu nại.');
      }
      nextStatus = target.dbStatus;
      data.status = nextStatus;
      if (target.subStatus) ctx.subStatus = target.subStatus;
      else delete ctx.subStatus;
      if (body.resolutionNote?.trim()) data.resolutionNote = body.resolutionNote.trim();
      if (nextStatus === 'RESOLVED') data.resolvedAt = new Date();
      if (nextStatus === 'CLOSED') data.closedAt = new Date();
      actionType = 'STATUS_CHANGED';
    }

    if (body.assignedAdminId !== undefined) {
      data.assignedAdminId = body.assignedAdminId || null;
      actionType = actionType || 'ASSIGNED';
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.supportTicket.update({ where: { id }, data });
      if (actionType) {
        await tx.supportTicketHistory.create({
          data: {
            ticketId: id, action: actionType, fromStatus: existing.status, toStatus: nextStatus,
            actorId: adminUser.id, note: body.note?.trim() || body.resolutionNote?.trim() || `Cập nhật ${body.stage || 'phụ trách'}`,
          },
        });
      }
    });
    return this.disputes.detail(id);
  }

  async addMessage(adminUser, id, body = {}) {
    const text = String(body.message || '').trim();
    if (!text) throw new BadRequestException('Nội dung phản hồi không được để trống.');
    const existing = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy hồ sơ khiếu nại.');
    if (existing.status === 'CLOSED') throw new BadRequestException('Hồ sơ đã đóng, không thể gửi phản hồi.');

    await this.prisma.$transaction([
      this.prisma.supportMessage.create({ data: { ticketId: id, senderId: adminUser.id, senderRole: 'ADMIN', body: text, isStaff: true } }),
      this.prisma.supportTicket.update({ where: { id }, data: { lastActivityAt: new Date(), lastStaffActivityAt: new Date(), version: { increment: 1 } } }),
    ]);
    return this.disputes.detail(id);
  }
}

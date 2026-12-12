import { Dependencies, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { validateInput } from '../support/domain/validate-input';
import { generateFeedbackCode } from './feedback.constants';
import { FEEDBACK_USER_SELECT, formatFeedback } from './feedback.presenter';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { ReplyFeedbackDto } from './dto/reply-feedback.dto';
import { ListFeedbackDto } from './dto/list-feedback.dto';

const FEEDBACK_INCLUDE = {
  user: { select: FEEDBACK_USER_SELECT },
  repliedBy: { select: { name: true } },
};

@Injectable()
@Dependencies(PrismaService)
export class FeedbackService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async create(user, body) {
    const dto = validateInput(CreateFeedbackDto, body);
    const created = await this.prisma.feedback.create({
      data: {
        feedbackCode: generateFeedbackCode(),
        userId: user.id,
        category: dto.category,
        title: dto.title,
        content: dto.content,
      },
      include: FEEDBACK_INCLUDE,
    });
    return { success: true, data: formatFeedback(created) };
  }

  async listMine(user) {
    const rows = await this.prisma.feedback.findMany({
      where: { userId: user.id },
      include: { repliedBy: { select: { name: true } } },
      orderBy: [{ createdAt: 'desc' }],
      take: 50,
    });
    return { success: true, data: rows.map(formatFeedback) };
  }

  async adminList(query) {
    const dto = validateInput(ListFeedbackDto, query);
    const where = {};
    if (dto.status) where.status = dto.status;
    if (dto.category) where.category = dto.category;
    if (dto.search) {
      where.OR = [
        { feedbackCode: { contains: dto.search, mode: 'insensitive' } },
        { title: { contains: dto.search, mode: 'insensitive' } },
        { content: { contains: dto.search, mode: 'insensitive' } },
        { user: { name: { contains: dto.search, mode: 'insensitive' } } },
        { user: { phone: { contains: dto.search, mode: 'insensitive' } } },
      ];
    }
    if (dto.dateFrom || dto.dateTo) {
      where.createdAt = {};
      if (dto.dateFrom) where.createdAt.gte = new Date(dto.dateFrom);
      if (dto.dateTo) {
        const end = new Date(dto.dateTo);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }
    const skip = (dto.page - 1) * dto.limit;
    const [rows, total, grouped, byCat] = await this.prisma.$transaction([
      this.prisma.feedback.findMany({ where, include: FEEDBACK_INCLUDE, orderBy: [{ createdAt: 'desc' }], skip, take: dto.limit }),
      this.prisma.feedback.count({ where }),
      this.prisma.feedback.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.feedback.groupBy({ by: ['category'], _count: { _all: true } }),
    ]);
    const stats = { NEW: 0, READ: 0, REPLIED: 0, TOTAL: 0, byCategory: {} };
    grouped.forEach((g) => { stats[g.status] = g._count._all; stats.TOTAL += g._count._all; });
    byCat.forEach((c) => { stats.byCategory[c.category] = c._count._all; });
    return {
      success: true,
      data: rows.map(formatFeedback),
      stats,
      pagination: { page: dto.page, limit: dto.limit, total, totalPages: Math.max(1, Math.ceil(total / dto.limit)) },
    };
  }

  async adminDetail(id) {
    const existing = await this.prisma.feedback.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy góp ý');
    const row = existing.status === 'NEW'
      ? await this.prisma.feedback.update({ where: { id }, data: { status: 'READ', readAt: new Date() }, include: FEEDBACK_INCLUDE })
      : await this.prisma.feedback.findUnique({ where: { id }, include: FEEDBACK_INCLUDE });
    return { success: true, data: formatFeedback(row) };
  }

  async adminMarkRead(id) {
    const existing = await this.prisma.feedback.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy góp ý');
    if (existing.status !== 'NEW') return this.adminDetail(id);
    const updated = await this.prisma.feedback.update({
      where: { id },
      data: { status: 'READ', readAt: new Date() },
      include: FEEDBACK_INCLUDE,
    });
    return { success: true, data: formatFeedback(updated) };
  }

  async adminReply(adminUser, id, body) {
    const dto = validateInput(ReplyFeedbackDto, body);
    const existing = await this.prisma.feedback.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Không tìm thấy góp ý');
    const now = new Date();
    const updated = await this.prisma.feedback.update({
      where: { id },
      data: { adminReply: dto.reply, repliedById: adminUser.id, repliedAt: now, readAt: existing.readAt || now, status: 'REPLIED' },
      include: FEEDBACK_INCLUDE,
    });
    return { success: true, data: formatFeedback(updated) };
  }
}

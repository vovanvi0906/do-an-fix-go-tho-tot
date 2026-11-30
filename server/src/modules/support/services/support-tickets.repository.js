import {
  Dependencies,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

const ORDER_SELECT = {
  select: {
    id: true,
    status: true,
    service: { select: { name: true } },
    category: { select: { name: true } },
  },
};
const PERSON = { select: { id: true, name: true, role: true } };
export const REQUESTER_INCLUDE = {
  order: ORDER_SELECT,
  attachments: { orderBy: { createdAt: 'asc' } },
};
export const ADMIN_INCLUDE = {
  ...REQUESTER_INCLUDE,
  requester: {
    select: { id: true, name: true, role: true, phone: true, email: true },
  },
  assignedAdmin: PERSON,
  histories: { orderBy: { createdAt: 'asc' }, include: { actor: PERSON } },
};
const NOT_FOUND = {
  code: 'SUPPORT_TICKET_NOT_FOUND',
  message: 'Không tìm thấy yêu cầu hỗ trợ',
};

@Injectable()
@Dependencies(PrismaService)
export class SupportTicketsRepository {
  constructor(prisma) {
    this.prisma = prisma;
  }

  // Ownership is part of the query: knowing an id or code is never enough.
  async findForRequester(id, userId, include = REQUESTER_INCLUDE) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id, requesterId: userId },
      include,
    });
    if (!ticket) throw new NotFoundException(NOT_FOUND);
    return ticket;
  }

  async findBasic(id) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id },
    });
    if (!ticket) throw new NotFoundException(NOT_FOUND);
    return ticket;
  }

  async findForAdmin(id) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id },
      include: ADMIN_INCLUDE,
    });
    if (!ticket) throw new NotFoundException(NOT_FOUND);
    return ticket;
  }

  messages(ticketId, after) {
    return this.prisma.supportMessage.findMany({
      where: {
        ticketId,
        ...(after ? { createdAt: { gt: new Date(after) } } : {}),
      },
      include: { sender: PERSON },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 200,
    });
  }

  // Same response for "missing" and "not yours" to avoid leaking other users' orders.
  async assertOrderAccess(user, orderId) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        customerId: true,
        worker: { select: { userId: true } },
      },
    });
    const owns =
      order &&
      ((user.role === 'WORKER' && order.worker?.userId === user.id) ||
        (user.role === 'CUSTOMER' && order.customerId === user.id));
    if (!owns) {
      throw new ForbiddenException({
        code: 'SUPPORT_ORDER_ACCESS_DENIED',
        message: 'Đơn hàng không tồn tại hoặc không thuộc tài khoản của bạn',
      });
    }
  }
}

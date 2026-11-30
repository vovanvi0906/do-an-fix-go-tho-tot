import { Dependencies, Injectable, Logger } from '@nestjs/common';
import { OrderGateway } from '../../orders/orders.gateway';
import { SUPPORT_SOCKET_EVENT } from '../domain/support.constants';

// Reuses the existing authenticated /orders Socket.IO namespace (no new connection).
// Callers invoke this only AFTER the DB transaction committed and only when state changed,
// so retries/idempotent replays never produce duplicate notifications.
@Injectable()
@Dependencies(OrderGateway)
export class SupportNotifierService {
  constructor(gateway) {
    this.gateway = gateway;
    this.logger = new Logger(SupportNotifierService.name);
  }

  payload(type, ticket, eventId) {
    return {
      eventId,
      type,
      ticketId: ticket.id,
      ticketCode: ticket.ticketCode,
      status: ticket.status,
      at: new Date().toISOString(),
    };
  }

  emit(rooms, payload) {
    try {
      const server = this.gateway?.server;
      if (!server) return;
      rooms.forEach((room) =>
        server.to(room).emit(SUPPORT_SOCKET_EVENT, payload),
      );
    } catch (error) {
      this.logger.warn(`Không phát được sự kiện hỗ trợ: ${error.message}`);
    }
  }

  toRequester(type, ticket, eventId) {
    const requesterId = ticket.requesterId || ticket.requester?.id;
    if (!requesterId) return;
    this.emit(
      [`user:${requesterId}`, 'admin_orders_room'],
      this.payload(type, ticket, eventId),
    );
  }

  toStaff(type, ticket, eventId) {
    this.emit(['admin_orders_room'], this.payload(type, ticket, eventId));
  }
}

import { Dependencies, Injectable, Logger } from '@nestjs/common';
import { OrderGateway } from '../../orders/orders.gateway';
import { WORKER_SERVICE_SOCKET_EVENT } from '../domain/worker-service.constants';

// Reuses the authenticated /orders namespace. Called only after commit and only on real changes.
@Injectable()
@Dependencies(OrderGateway)
export class WorkerServiceNotifierService {
  constructor(gateway) {
    this.gateway = gateway;
    this.logger = new Logger(WorkerServiceNotifierService.name);
  }

  emit(rooms, payload) {
    try {
      const server = this.gateway?.server;
      if (!server) return;
      const body = { ...payload, at: new Date().toISOString() };
      rooms.forEach((room) =>
        server.to(room).emit(WORKER_SERVICE_SOCKET_EVENT, body),
      );
    } catch (error) {
      this.logger.warn(`Không phát được sự kiện dịch vụ: ${error.message}`);
    }
  }

  toWorker(userId, payload) {
    if (userId) this.emit([`user:${userId}`, 'admin_orders_room'], payload);
  }

  toAdmins(payload) {
    this.emit(['admin_orders_room'], payload);
  }
}

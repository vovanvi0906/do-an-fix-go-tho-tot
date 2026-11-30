import { Injectable, Dependencies } from '@nestjs/common';
import { OrderGateway } from '../orders/orders.gateway';
import { BANK_ACCOUNT_EVENT } from './bank-account.policy';
@Injectable()
@Dependencies(OrderGateway)
export class BankAccountNotifier {
  constructor(gateway) {
    this.gateway = gateway;
  }
  emit(userId, events) {
    for (const event of events || []) {
      try {
        this.gateway?.server
          ?.to(`user:${userId}`)
          .emit(BANK_ACCOUNT_EVENT, event);
        this.gateway?.server
          ?.to('admin_orders_room')
          .emit(BANK_ACCOUNT_EVENT, event);
      } catch {
        /* Durable audit events remain available through GET /events. */
      }
    }
  }
}

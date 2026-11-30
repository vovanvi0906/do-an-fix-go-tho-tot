import { Test } from '@nestjs/testing';
import { PassportModule } from '@nestjs/passport';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { PrismaService } from '../../src/infrastructure/database/prisma.service';
import { JwtStrategy } from '../../src/modules/auth/strategies/jwt.strategy';
import { OrderGateway } from '../../src/modules/orders/orders.gateway';
import { SupportTicketsController } from '../../src/modules/support/controllers/support-tickets.controller';
import { AdminSupportTicketsController } from '../../src/modules/support/controllers/admin-support-tickets.controller';
import { SupportTicketsRepository } from '../../src/modules/support/services/support-tickets.repository';
import { SupportTicketCreateService } from '../../src/modules/support/services/support-ticket-create.service';
import { SupportTicketsService } from '../../src/modules/support/services/support-tickets.service';
import { SupportTicketCloseService } from '../../src/modules/support/services/support-ticket-close.service';
import { SupportMessagesService } from '../../src/modules/support/services/support-messages.service';
import { AdminSupportService } from '../../src/modules/support/services/admin-support.service';
import { AdminSupportWorkflowService } from '../../src/modules/support/services/admin-support-workflow.service';
import { SupportAttachmentsService } from '../../src/modules/support/services/support-attachments.service';
import { SupportNotifierService } from '../../src/modules/support/services/support-notifier.service';
import { SUPPORT_ATTACHMENT_STORAGE } from '../../src/modules/support/services/support-attachment.storage';
import { assertSupportDisposable } from './disposable.cjs';

export const PNG = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(64, 1)]);

// Fake storage + fake socket server: real HTTP, JWT, RBAC, validation and PostgreSQL.
export function fakes() {
  const storage = {
    uploads: [], removed: [], fail: false,
    async upload(buffer, key) { if (this.fail) throw Object.assign(new Error('boom'), { http_code: 500 }); this.uploads.push(key); },
    async remove(key) { this.removed.push(key); },
    signedUrl: (key) => `https://signed.test/${key}?expires=600`,
  };
  const emitted = [];
  const server = { to: (room) => ({ emit: (event, payload) => emitted.push({ room, event, payload }) }) };
  return { storage, emitted, gateway: { server } };
}

export async function boot(tag) {
  const db = new PrismaClient({ datasourceUrl: assertSupportDisposable(process.env.SUPPORT_DISPOSABLE_DATABASE_URL) });
  expect((await db.$queryRaw`SELECT current_database() AS name`)[0].name).toBe('fixgo_support_disposable');
  const f = fakes();
  const moduleRef = await Test.createTestingModule({
    imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
    controllers: [SupportTicketsController, AdminSupportTicketsController],
    providers: [
      SupportTicketsRepository, SupportTicketCreateService, SupportTicketsService, SupportTicketCloseService,
      SupportMessagesService, AdminSupportService, AdminSupportWorkflowService, SupportAttachmentsService,
      SupportNotifierService, JwtStrategy,
      { provide: PrismaService, useValue: db },
      { provide: OrderGateway, useValue: f.gateway },
      { provide: SUPPORT_ATTACHMENT_STORAGE, useValue: f.storage },
    ],
  }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  const jwt = new JwtService({ secret: process.env.JWT_SECRET || 'super-secret' });
  // Token role is deliberately forged as ADMIN: JwtStrategy must re-read the DB role.
  const token = (user) => jwt.sign({ sub: user.id, role: 'ADMIN' }, { expiresIn: '5m' });
  const call = (method, path, user) => {
    const r = request(app.getHttpServer())[method](path);
    return user ? r.set('Authorization', `Bearer ${token(user)}`) : r;
  };
  const fx = await fixtures(db, tag);
  return { db, app, call, ...f, ...fx };
}

async function fixtures(db, tag) {
  const user = (role, name) => db.user.create({ data: { role, status: 'ACTIVE', name: `${name} ${tag}` } });
  const [workerA, workerB, customer, admin1, admin2] = await Promise.all([
    user('WORKER', 'Thợ A'), user('WORKER', 'Thợ B'), user('CUSTOMER', 'Khách'), user('ADMIN', 'Admin 1'), user('ADMIN', 'Admin 2'),
  ]);
  const profileA = await db.workerProfile.create({ data: { userId: workerA.id, approvalStatus: 'APPROVED' } });
  const profileB = await db.workerProfile.create({ data: { userId: workerB.id, approvalStatus: 'APPROVED' } });
  const category = await db.serviceCategory.create({ data: { name: `Điện ${tag}`, slug: `dien-${tag}` } });
  const order = (workerId) =>
    db.order.create({ data: { customerId: customer.id, workerId, categoryId: category.id, status: 'COMPLETED', addressText: 'Disposable fixture', lat: 0, lng: 0, estimatedPrice: 150000 } });
  const [orderA, orderB] = [await order(profileA.id), await order(profileB.id)];
  return { workerA, workerB, customer, admin1, admin2, orderA, orderB };
}

let seq = 0;
export const rid = (tag) => `${tag}-${Date.now()}-${(seq += 1)}`.slice(0, 64);
export const ticketBody = (tag, extra = {}) => ({
  category: 'PAYMENT', subject: 'Chưa nhận được thu nhập', description: 'Đơn đã hoàn thành nhưng thu nhập chưa ghi nhận.', clientRequestId: rid(tag), ...extra,
});

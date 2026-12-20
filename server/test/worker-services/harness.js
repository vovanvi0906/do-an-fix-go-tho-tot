import { Test } from '@nestjs/testing';
import { PassportModule } from '@nestjs/passport';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { PrismaService } from '../../src/infrastructure/database/prisma.service';
import { JwtStrategy } from '../../src/modules/auth/strategies/jwt.strategy';
import { OrderGateway } from '../../src/modules/orders/orders.gateway';
import { WorkerServicesController } from '../../src/modules/worker-services/controllers/worker-services.controller';
import { AdminWorkerServicesController } from '../../src/modules/worker-services/controllers/admin-worker-services.controller';
import { WorkerServiceRegistryService } from '../../src/modules/worker-services/services/worker-service-registry.service';
import { WorkerServiceRequestService } from '../../src/modules/worker-services/services/worker-service-request.service';
import { WorkerServiceAvailabilityService } from '../../src/modules/worker-services/services/worker-service-availability.service';
import { AdminWorkerServiceQueryService } from '../../src/modules/worker-services/services/admin-worker-service-query.service';
import { AdminWorkerServiceReviewService } from '../../src/modules/worker-services/services/admin-worker-service-review.service';
import { WorkerServiceNotifierService } from '../../src/modules/worker-services/services/worker-service-notifier.service';
import { WorkerServiceEventsService } from '../../src/modules/worker-services/services/worker-service-events.service';
import { assertSvcDisposable } from './disposable.cjs';

export async function boot(tag) {
  const db = new PrismaClient({ datasourceUrl: assertSvcDisposable(process.env.SVC_DISPOSABLE_DATABASE_URL) });
  expect((await db.$queryRaw`SELECT current_database() AS name`)[0].name).toBe('fixgo_worker_services_disposable');
  const emitted = [];
  const gateway = { server: { to: (room) => ({ emit: (event, payload) => emitted.push({ room, event, payload }) }) } };
  const moduleRef = await Test.createTestingModule({
    imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
    controllers: [WorkerServicesController, AdminWorkerServicesController],
    providers: [
      WorkerServiceRegistryService, WorkerServiceRequestService, WorkerServiceAvailabilityService,
      AdminWorkerServiceQueryService, AdminWorkerServiceReviewService, WorkerServiceNotifierService, WorkerServiceEventsService, JwtStrategy,
      { provide: PrismaService, useValue: db },
      { provide: OrderGateway, useValue: gateway },
    ],
  }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  const jwt = new JwtService({ secret: process.env.JWT_SECRET || 'super-secret' });
  // Forged ADMIN claim: JwtStrategy must re-read the real role from the DB.
  const call = (method, path, user) => {
    const r = request(app.getHttpServer())[method](path);
    return user ? r.set('Authorization', `Bearer ${jwt.sign({ sub: user.id, role: 'ADMIN' }, { expiresIn: '5m' })}`) : r;
  };
  return { db, app, call, emitted, tag, ...(await fixtures(db, tag)) };
}

async function fixtures(db, tag) {
  const user = (role, name) => db.user.create({ data: { role, status: 'ACTIVE', name: `${name} ${tag}` } });
  const worker = async (name, approvalStatus, extra = {}) => {
    const u = await user('WORKER', name);
    const p = await db.workerProfile.create({ data: { userId: u.id, approvalStatus, fullName: `${name} ${tag}`, idCardNumber: '012345678901', ...extra } });
    // Positive matching fixtures must satisfy the wallet prerequisite introduced after this harness.
    await db.workerWallet.create({ data: { workerId: p.id, balance: 1000000 } });
    return { ...u, profile: p };
  };
  const cat = await db.serviceCategory.create({ data: { name: `Điện lạnh ${tag}`, slug: `dl-${tag}` } });
  const t1 = await db.serviceTarget.create({ data: { categoryId: cat.id, name: 'Máy lạnh', slug: `ml-${tag}` } });
  const t2 = await db.serviceTarget.create({ data: { categoryId: cat.id, name: 'Máy cũ', slug: `mc-${tag}`, isActive: false } });
  const svc = (name, extra = {}) => db.service.create({ data: { name: `${name} ${tag}`, categoryId: cat.id, targetId: t1.id, basePrice: 200000, ...extra } });
  const s = {
    clean: await svc('Vệ sinh máy lạnh'), fix: await svc('Sửa chữa máy lạnh'), maintain: await svc('Bảo trì máy lạnh'),
    oldTarget: await svc('Sửa máy cũ', { targetId: t2.id }), disabled: await svc('Dịch vụ đã tắt', { isActive: false }),
    noTarget: await svc('Kiểm tra tổng quát', { targetId: null }),
  };
  const online = { isOnline: true, currentLat: 10.8, currentLng: 106.7 };
  const wa = await worker('Thợ A', 'APPROVED', online);
  const wb = await worker('Thợ B', 'APPROVED', online);
  const wd = await worker('Thợ Draft', 'DRAFT');
  const wr = await worker('Thợ Rejected', 'REJECTED');
  await db.workerService.create({ data: { workerId: wa.profile.id, serviceId: s.clean.id, approvalStatus: 'APPROVED' } });
  await db.workerService.create({ data: { workerId: wb.profile.id, serviceId: s.clean.id, approvalStatus: 'APPROVED' } });
  const [admin1, admin2, customer] = [await user('ADMIN', 'Admin 1'), await user('ADMIN', 'Admin 2'), await user('CUSTOMER', 'Khách')];
  return { cat, s, wa, wb, wd, wr, admin1, admin2, customer };
}

export const statusOf = (res, serviceId) => res.body.data.find((x) => x.serviceId === serviceId)?.status;

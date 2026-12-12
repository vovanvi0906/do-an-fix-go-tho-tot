import { OrderWorkflowService } from '../order-workflow.service';
import { OrdersService } from '../orders.service';
import { AdminService } from '../../admin/admin.service';

describe('Catalog Sync and Server-side Commercial Invariants', () => {
  let ordersService, adminService, tx;

  beforeEach(() => {
    ordersService = Object.create(OrdersService.prototype);
    adminService = Object.create(AdminService.prototype);
    tx = {
      systemSetting: { findFirst: jest.fn().mockResolvedValue(null) },
      order: { create: jest.fn().mockImplementation(async ({ data }) => ({ id: 'order-99', ...data })) },
      orderStatusHistory: { create: jest.fn() },
      orderImage: { create: jest.fn() },
    };
    ordersService.prisma = {
      user: { findUnique: jest.fn().mockResolvedValue({ id: 'user-1', role: 'CUSTOMER', status: 'ACTIVE' }) },
      service: { findFirst: jest.fn() },
      serviceCategory: { findFirst: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn().mockImplementation((fn) => fn(tx)),
    };
    ordersService.orderWorkflowService = new OrderWorkflowService(ordersService.prisma, {});
    ordersService.orderQueueService = { scheduleRadiusExpansion: jest.fn() };
    ordersService.matchNearbyWorkers = jest.fn().mockResolvedValue([]);
    ordersService.ordersGateway = { broadcastNewOrderToWorkers: jest.fn() };
  });

  it('rejects order creation if service is deactivated in DB regardless of cache', async () => {
    ordersService.prisma.service.findFirst.mockResolvedValue(null);
    await expect(
      ordersService.createOrder('user-1', { serviceId: 'deactivated-srv', lat: 10.7, lng: 106.6 })
    ).rejects.toThrow();
  });

  it('enforces current DB price over stale client/cache price', async () => {
    const liveDbService = {
      id: 'srv-live',
      categoryId: 'cat-1',
      basePrice: 150000,
      category: { id: 'cat-1', basePrice: 100000, commissionPercent: 10 },
    };
    ordersService.prisma.service.findFirst.mockResolvedValue(liveDbService);

    const order = await ordersService.createOrder('user-1', {
      serviceId: 'srv-live',
      lat: 10.7,
      lng: 106.6,
      estimatedPrice: 90000,
    });

    expect(order.estimatedPrice).toBe(150000);
  });

  it('reports a failed AI sync without disrupting an already saved catalog change', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('AI service offline'));
    await expect(adminService.notifyAiServiceSync()).resolves.toMatchObject({status:'unavailable'});
  });

  it('emits realtime catalog sync events on OrdersGateway after service update', async () => {
    const updatedService = {
      id: 'srv-live',
      name: 'Sửa ổ cắm',
      basePrice: 220000,
      unit: 'lần',
      category: { id: 'cat-1' },
      target: { id: 'tgt-1' },
    };
    const svc = Object.create(AdminService.prototype);
    svc.prisma = {
      service: {
        findUnique: jest.fn().mockResolvedValue({ id: 'srv-live', basePrice: 120000 }),
        update: jest.fn().mockResolvedValue(updatedService),
      },
    };
    svc.adminGateway = { emitServiceUpdated: jest.fn(), emitCategoryUpdated: jest.fn() };
    svc.ordersGateway = { emitCatalogUpdated: jest.fn() };
    svc.notifyAiServiceSync = jest.fn();

    await svc.updateService('srv-live', { basePrice: 220000 });

    expect(svc.adminGateway.emitServiceUpdated).toHaveBeenCalledWith('update', updatedService);
    expect(svc.ordersGateway.emitCatalogUpdated).toHaveBeenCalledWith('update', { service: updatedService });
  });

  it('does not emit delete event if deleted service does not exist in DB', async () => {
    const svc = Object.create(AdminService.prototype);
    svc.prisma = { service: { findUnique: jest.fn().mockResolvedValue(null) } };
    svc.adminGateway = { emitServiceUpdated: jest.fn() };
    svc.ordersGateway = { emitCatalogUpdated: jest.fn() };

    await expect(svc.deleteService('missing-srv')).rejects.toThrow();
    expect(svc.adminGateway.emitServiceUpdated).not.toHaveBeenCalled();
    expect(svc.ordersGateway.emitCatalogUpdated).not.toHaveBeenCalled();
  });

  it('excludes services under inactive targets when listing category services', async () => {
    const { ServicesService } = require('../../services/services.service');
    const prisma = {
      service: { findMany: jest.fn().mockResolvedValue([]) },
    };
    await new ServicesService(prisma).getServices('cat-1');
    expect(prisma.service.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isActive: true,
          categoryId: 'cat-1',
          category: { isActive: true },
          AND: expect.arrayContaining([
            { OR: [{ targetId: null }, { target: { isActive: true } }] },
          ]),
        }),
      }),
    );
  });

  it('exposes manual Admin AI catalog sync through AdminController', async () => {
    const { AdminController } = require('../../admin/admin.controller');
    const adminService = { notifyAiServiceSync: jest.fn().mockResolvedValue({ status: 'synced', targetCount: 70 }) };
    await expect(new AdminController(adminService).syncAiCatalog()).resolves.toEqual({ status: 'synced', targetCount: 70 });
  });
});

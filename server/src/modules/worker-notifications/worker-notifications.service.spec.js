import { WorkerNotificationsService } from './worker-notifications.service';

describe('Worker notification job context', () => {
  let tx, service;
  const notification = (id, targetId, target = 'ORDER') => ({
    id,
    targetId,
    target,
    category: 'JOB',
    title: 'Đã xác nhận đến nơi',
    body: `Công việc #${targetId}. Mở chi tiết để xem cập nhật.`,
    readAt: null,
  });
  beforeEach(() => {
    tx = {
      user: {
        findUnique: jest.fn(async () => ({
          role: 'WORKER',
          status: 'ACTIVE',
          workerProfile: { id: 'worker-1' },
        })),
      },
      workerNotification: {
        count: jest.fn(async () => 3),
        findMany: jest.fn(),
      },
      order: { findMany: jest.fn() },
    };
    service = new WorkerNotificationsService({
      $transaction: (callback) => callback(tx),
    });
  });

  it('enriches existing order and offer notifications in one lookup without changing read state or navigation', async () => {
    const old = notification('n1', 'order-1');
    const offer = notification('n2', 'order-1', 'AVAILABLE_JOBS');
    const account = {
      id: 'n3',
      category: 'ACCOUNT',
      target: 'PROFILE',
      body: 'Hồ sơ đã được duyệt',
    };
    tx.workerNotification.findMany.mockResolvedValue([old, offer, account]);
    tx.order.findMany.mockResolvedValue([
      {
        id: 'order-1',
        service: { name: 'Lắp đặt vòi mới' },
        customer: { name: 'Nguyễn Văn An' },
        addressText: '306, Lê Đức Thọ',
      },
    ]);
    const result = await service.list('user-1');
    expect(result.items[0]).toEqual({
      ...old,
      body: 'Lắp đặt vòi mới\nKhách hàng: Nguyễn Văn An\nĐịa chỉ: 306, Lê Đức Thọ',
    });
    expect(result.items[1]).toEqual({ ...offer, body: result.items[0].body });
    expect(result.items[2]).toEqual(account);
    expect(tx.order.findMany).toHaveBeenCalledTimes(1);
    expect(tx.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: ['order-1'] } } }),
    );
    expect(tx.workerNotification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workerId: 'worker-1' },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
  });

  it('uses profile names and category fallback and handles deleted orders', async () => {
    tx.workerNotification.findMany.mockResolvedValue([
      notification('n1', 'o1'),
      notification('n2', 'deleted'),
    ]);
    tx.order.findMany.mockResolvedValue([
      {
        id: 'o1',
        category: { name: 'Sửa điện' },
        customer: {
          name: 'Tên tài khoản',
          customerProfile: { fullName: 'Tên khách hàng' },
        },
      },
    ]);
    const { items } = await service.list('user-1');
    expect(items[0].body).toBe(
      'Sửa điện\nKhách hàng: Tên khách hàng\nĐịa chỉ: Chưa có địa chỉ',
    );
    expect(items[1].body).toBe(
      'Thông tin công việc không còn khả dụng. Mở chi tiết để kiểm tra.',
    );
  });

  it('does not query orders for account notifications and retains filters', async () => {
    tx.workerNotification.findMany.mockResolvedValue([
      { id: 'n1', category: 'ACCOUNT', body: 'FaceID đã được duyệt' },
    ]);
    await service.list('user-1', { category: 'ACCOUNT', unreadOnly: 'true' });
    expect(tx.order.findMany).not.toHaveBeenCalled();
    expect(tx.workerNotification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workerId: 'worker-1', category: 'ACCOUNT', readAt: null },
      }),
    );
  });

  it('preserves cancellation reasons and payment details while removing the order code', async () => {
    tx.workerNotification.findMany.mockResolvedValue([
      {
        ...notification('cancel', 'o1'),
        body: 'Công việc #ABC123. Khách thay đổi lịch.',
      },
      {
        ...notification('payment', 'o1'),
        body: 'Công việc #ABC123. Số tiền thanh toán: 150000 đ.',
      },
    ]);
    tx.order.findMany.mockResolvedValue([
      {
        id: 'o1',
        service: { name: 'Sửa điện' },
        customerProfile: { fullName: 'An' },
        addressText: 'Lê Đức Thọ',
      },
    ]);
    const { items } = await service.list('user-1');
    expect(items[0].body).toContain('Khách thay đổi lịch.');
    expect(items[1].body).toContain('Số tiền thanh toán: 150000 đ.');
    expect(items.every((item) => !item.body.includes('#ABC123'))).toBe(true);
  });
});

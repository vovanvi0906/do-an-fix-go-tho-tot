import { BadRequestException, NotFoundException } from '@nestjs/common';
import { FeedbackService } from './feedback.service';

describe('FeedbackService', () => {
  let prisma;
  let service;

  beforeEach(() => {
    prisma = {
      feedback: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      $transaction: jest.fn((ops) => Promise.all(ops)),
    };
    service = new FeedbackService(prisma);
  });

  it('creates customer feedback with valid category and content', async () => {
    prisma.feedback.create.mockResolvedValue({
      id: 'fb-1',
      feedbackCode: 'GY-2026-ABC12',
      category: 'FEATURE_IDEA',
      title: 'Thêm dark mode',
      content: 'Nên có thêm giao diện tối cho mắt dễ chịu',
      status: 'NEW',
      user: { id: 'u1', name: 'Vĩ', phone: '0961287072', role: 'CUSTOMER' },
    });

    const res = await service.create(
      { id: 'u1' },
      { category: 'FEATURE_IDEA', title: 'Thêm dark mode', content: 'Nên có thêm giao diện tối cho mắt dễ chịu' }
    );

    expect(res.success).toBe(true);
    expect(res.data.category).toBe('FEATURE_IDEA');
    expect(prisma.feedback.create).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid short content with BadRequestException', async () => {
    await expect(
      service.create({ id: 'u1' }, { category: 'BUG_REPORT', title: 'Lỗi', content: 'Ngắn' })
    ).rejects.toThrow(BadRequestException);
  });

  it('marks NEW feedback as READ when admin opens detail and records reply when admin replies', async () => {
    prisma.feedback.findUnique.mockResolvedValueOnce({ id: 'fb-1', status: 'NEW' });
    prisma.feedback.update.mockResolvedValueOnce({
      id: 'fb-1', feedbackCode: 'GY-2026-ABC12', category: 'BUG_REPORT',
      title: 'Lỗi map', content: 'Bản đồ load chậm khi mất GPS', status: 'READ',
    });

    const detail = await service.adminDetail('fb-1');
    expect(detail.data.status).toBe('READ');

    prisma.feedback.findUnique.mockResolvedValueOnce({ id: 'fb-1', status: 'READ', readAt: new Date() });
    prisma.feedback.update.mockResolvedValueOnce({
      id: 'fb-1', feedbackCode: 'GY-2026-ABC12', category: 'BUG_REPORT',
      title: 'Lỗi map', content: 'Bản đồ load chậm khi mất GPS', status: 'REPLIED',
      adminReply: 'Đã tối ưu ở bản mới!', repliedBy: { name: 'Admin FixGo' },
    });

    const replied = await service.adminReply({ id: 'admin-1' }, 'fb-1', { reply: 'Đã tối ưu ở bản mới!' });
    expect(replied.data.status).toBe('REPLIED');
    expect(replied.data.adminReply).toBe('Đã tối ưu ở bản mới!');
  });

  it('throws NotFoundException when feedback id does not exist', async () => {
    prisma.feedback.findUnique.mockResolvedValueOnce(null);
    await expect(service.adminDetail('missing-id')).rejects.toThrow(NotFoundException);
  });
});

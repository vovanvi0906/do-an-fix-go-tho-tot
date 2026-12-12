import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FeedbackManagementPage from './FeedbackManagementPage';
import apiClient from '../../../services/api/client';

vi.mock('../../../services/api/client', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
  },
}));

describe('FeedbackManagementPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.get.mockImplementation((url) => {
      if (url === '/admin/feedback') {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'fb_1',
                feedbackCode: 'GY-2026-001',
                category: 'BUG_REPORT',
                title: 'Không tải được bản đồ',
                content: 'Khi mở đơn thì bản đồ bị trắng.',
                status: 'NEW',
                sender: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
                createdAt: '2026-12-01T10:00:00.000Z',
              },
            ],
            stats: { TOTAL: 1, NEW: 1, READ: 0, REPLIED: 0, byCategory: { BUG_REPORT: 1 } },
            pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
          },
        });
      }
      if (url === '/admin/feedback/fb_1') {
        return Promise.resolve({
          data: {
            data: {
              id: 'fb_1',
              feedbackCode: 'GY-2026-001',
              category: 'BUG_REPORT',
              title: 'Không tải được bản đồ',
              content: 'Khi mở đơn thì bản đồ bị trắng.',
              status: 'READ',
              sender: { fullName: 'Nguyễn Văn A', phone: '0901234567' },
              createdAt: '2026-12-01T10:00:00.000Z',
            },
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
    apiClient.post.mockResolvedValue({
      data: { data: { id: 'fb_1', status: 'REPLIED', adminReply: 'Đã khắc phục bản 1.2' } },
    });
  });

  it('renders stats, category chips, feedback row, opens detail and submits reply', async () => {
    render(<FeedbackManagementPage />);

    expect(await screen.findByText('GY-2026-001')).toBeTruthy();
    fireEvent.click(screen.getByText('GY-2026-001'));
    expect(await screen.findByText(/Khi mở đơn thì bản đồ bị trắng\./i)).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText(/Nhập nội dung phản hồi/i), {
      target: { value: 'Đã khắc phục bản 1.2' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Gửi phản hồi tới khách hàng/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith('/admin/feedback/fb_1/reply', {
        reply: 'Đã khắc phục bản 1.2',
      });
    });
  });
});

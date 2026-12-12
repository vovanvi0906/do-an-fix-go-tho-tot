import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DisputesPage from './DisputesPage';
import { apiClient } from '../../../services/api/client';

vi.mock('../../../services/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('DisputesPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.clearAllMocks();
    apiClient.get.mockImplementation((url) => {
      if (url === '/admin/disputes/summary') {
        return Promise.resolve({
          data: { total: 1, OPEN: 1, IN_REVIEW: 0, WAITING_RESPONSE: 0, RESOLVED: 0, CLOSED: 0, OVERDUE: 0, unlinkedOrders: 1 },
        });
      }
      if (url === '/admin/disputes') {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'disp_1',
                ticketCode: 'KN261201-ABC',
                subject: 'Tranh chấp phí phát sinh',
                description: 'Khách báo thợ thu thêm 150k ngoài báo giá',
                stage: 'OPEN',
                priority: 'HIGH',
                disputeType: 'EXTRA_FEE_DISPUTE',
                overdue: false,
                requester: { id: 'c1', name: 'Nguyễn Khách', phone: '0901112222' },
                assignedAdmin: null,
                order: { id: 'ord_99887766', worker: { id: 'w1', fullName: 'Lê Văn Thợ' } },
                lastActivityAt: '2026-12-01T10:00:00.000Z',
              },
            ],
            pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
            unlinkedOrders: [
              {
                id: 'ord_unlinked_1',
                service: { name: 'Sửa ống nước' },
                customer: { name: 'Phạm A' },
                worker: { fullName: 'Trần B' },
                createdAt: '2026-12-01T08:00:00.000Z',
              },
            ],
            assignees: [{ id: 'adm_1', name: 'Admin Chính' }],
          },
        });
      }
      if (url === '/admin/disputes/disp_1') {
        return Promise.resolve({
          data: {
            id: 'disp_1',
            ticketCode: 'KN261201-ABC',
            subject: 'Tranh chấp phí phát sinh',
            description: 'Khách báo thợ thu thêm 150k ngoài báo giá',
            stage: 'OPEN',
            priority: 'HIGH',
            disputeType: 'EXTRA_FEE_DISPUTE',
            version: 1,
            requester: { name: 'Nguyễn Khách', phone: '0901112222' },
            orderDetail: { id: 'ord_99887766', status: 'DISPUTED', estimatedPrice: 300000, finalPrice: 450000 },
            messages: [],
            attachments: [],
            histories: [],
            internalNotes: [],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
    apiClient.patch.mockResolvedValue({
      data: { id: 'disp_1', ticketCode: 'KN261201-ABC', stage: 'IN_REVIEW', version: 2, messages: [], histories: [] },
    });
  });

  it('renders KPIs, unlinked DISPUTED orders alert, and dispute rows', async () => {
    render(
      <MemoryRouter>
        <DisputesPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('KN261201-ABC')).toBeTruthy();
    expect(screen.getByText(/Phát hiện 1 đơn hàng ở trạng thái DISPUTED chưa có hồ sơ xử lý/i)).toBeTruthy();
    expect(screen.getAllByText(/Tranh chấp phí phát sinh/i).length).toBeGreaterThan(1);
  });

  it('opens dispute detail modal and transitions stage to IN_REVIEW', async () => {
    render(
      <MemoryRouter>
        <DisputesPage />
      </MemoryRouter>,
    );

    await screen.findByText('KN261201-ABC');
    fireEvent.click(screen.getByRole('button', { name: /^Xử lý$/i }));
    await screen.findByText(/Hồ sơ tranh chấp KN261201-ABC/i);
    fireEvent.click(screen.getByRole('button', { name: /Tiếp nhận xử lý/i }));

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith(
        '/admin/disputes/disp_1/workflow',
        expect.objectContaining({ stage: 'IN_REVIEW', expectedVersion: 1 }),
      );
    });
  });
});

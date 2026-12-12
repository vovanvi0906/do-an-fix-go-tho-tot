import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CommissionsPage from './CommissionsPage';
import { apiClient } from '../../../services/api/client';

vi.mock('../../../services/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

let configuredRate = 15;

describe('CommissionsPage', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    vi.clearAllMocks();
    configuredRate = 15;
    apiClient.patch.mockImplementation(async (_url, body) => {
      configuredRate = body.defaultCommissionRate;
      return { data: { success: true, data: { configuredRate } } };
    });
    apiClient.get.mockImplementation((url) => {
      if (url === '/admin/commissions/summary') {
        return Promise.resolve({
          data: {
            totalGmv: 600000,
            expectedCommission: 75000,
            recordedCommission: 90000,
            collectedCommission: 90000,
            uncollectedOrOffset: 0,
            totalWorkerEarnings: 510000,
            policy: {
              configuredRate,
              effectiveOrderRate: configuredRate,
              minimumBalance: 500000,
              updatedAt: '2026-12-01T10:00:00.000Z',
              snapshotImmutable: true,
              enforcementNote: 'Đơn hàng giữ snapshot 15%.',
            },
          },
        });
      }
      if (url === '/admin/commissions') {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'com_1',
                orderId: 'ord_1234567890',
                worker: { id: 'w1', fullName: 'Trần Văn Thợ' },
                category: { id: 'c1', name: 'Điện lạnh' },
                service: { id: 's1', name: 'Vệ sinh điều hòa' },
                grossAmount: 600000,
                commissionPercent: 15,
                commissionAmount: 90000,
                workerEarnings: 510000,
                paymentMethod: 'CASH',
                paymentStatus: 'PAID',
                createdAt: '2026-12-01T10:00:00.000Z',
              },
            ],
            pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
          },
        });
      }
      if (url === '/admin/commissions/analytics') {
        return Promise.resolve({
          data: {
            timeline: [{ label: '2026-12-01', gmv: 600000, commission: 90000, net: 510000, count: 1 }],
            byCategory: [{ name: 'Điện lạnh', gmv: 600000, commission: 90000, count: 1 }],
            byWorker: [{ id: 'w1', fullName: 'Trần Văn Thợ', gmv: 600000, commission: 90000, net: 510000, count: 1 }],
          },
        });
      }
      if (url === '/admin/service-categories') {
        return Promise.resolve({ data: [{ id: 'c1', name: 'Điện lạnh' }] });
      }
      if (url === '/admin/commissions/export') {
        return Promise.resolve({ data: { fileName: 'comm.csv', content: 'Mã đơn\nord_1' } });
      }
      return Promise.resolve({ data: {} });
    });
  });

  it('renders GMV, recorded commission, policy banner and commission rows', async () => {
    render(
      <MemoryRouter>
        <CommissionsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Hoa hồng & Chiết khấu nền tảng/i)).toBeTruthy();
    expect(await screen.findByText('Trần Văn Thợ')).toBeTruthy();
    expect(screen.getByText(/Chính sách hoa hồng hiện hành: 15%/i)).toBeTruthy();
    expect(screen.getAllByText(/90\.000/).length).toBeGreaterThan(0);
  });

  it('opens commission detail modal when clicking row', async () => {
    render(
      <MemoryRouter>
        <CommissionsPage />
      </MemoryRouter>,
    );

    await screen.findByText('Trần Văn Thợ');
    fireEvent.click(screen.getByRole('button', { name: /Chi tiết/i }));
    await waitFor(() => {
      expect(screen.getByText(/Chi tiết hoa hồng đơn #ord_1234/i)).toBeTruthy();
    });
  });

  it('edits and applies a zero-percent policy directly from the commission page', async () => {
    render(<MemoryRouter><CommissionsPage /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Chỉnh tỷ lệ hoa hồng' }));
    fireEvent.change(screen.getByLabelText('Tỷ lệ hoa hồng FixGo (%)'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình hoa hồng' }));
    await waitFor(() => expect(apiClient.patch).toHaveBeenCalledWith('/admin/commissions/policy', {
      defaultCommissionRate: 0, expectedUpdatedAt: '2026-12-01T10:00:00.000Z',
    }));
    await screen.findByText('Chính sách hoa hồng hiện hành: 0%');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the editor open when another admin has changed the policy', async () => {
    apiClient.patch.mockRejectedValue({ response: { data: { message: 'Cấu hình đã được thay đổi. Vui lòng tải lại và thử lại.' } } });
    render(<MemoryRouter><CommissionsPage /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Chỉnh tỷ lệ hoa hồng' }));
    fireEvent.change(screen.getByLabelText('Tỷ lệ hoa hồng FixGo (%)'), { target: { value: '22.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình hoa hồng' }));
    await screen.findByText('Cấu hình đã được thay đổi. Vui lòng tải lại và thử lại.');
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});

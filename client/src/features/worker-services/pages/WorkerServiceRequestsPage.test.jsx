import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import WorkerServiceRequestsPage from './WorkerServiceRequestsPage';
import { workerServiceRequestsService as api } from '../services/workerServiceRequests.service';

vi.mock('../../../services/socket/socketService', () => ({ socketService: { connect: vi.fn(), on: vi.fn(), off: vi.fn() } }));
vi.mock('../services/workerServiceRequests.service', () => ({
  workerServiceRequestsService: { list: vi.fn(), workerDetail: vi.fn(), approve: vi.fn(), reject: vi.fn(), bulkApprove: vi.fn(), categories: vi.fn() },
  errorMessage: (err) => err?.response?.data?.message || err.message,
}));

const row = (id, over = {}) => ({ id, serviceName: `Dịch vụ ${id}`, approvalStatus: 'PENDING', version: 3, offered: true,
  category: { name: 'Điện lạnh' }, target: { name: 'Máy lạnh' }, requestedAt: '2026-11-30T01:00:00Z',
  worker: { id: 'w1', fullName: 'Thợ A', phone: '0900' }, ...over });

beforeEach(() => {
  vi.clearAllMocks();
  api.categories.mockResolvedValue([{ id: 'c1', name: 'Điện lạnh' }]);
  api.list.mockResolvedValue({ data: [row('r1'), row('r2')], pagination: { page: 1, totalPages: 1, total: 2 }, stats: { PENDING: 9, APPROVED: 4, REJECTED: 1 } });
  api.workerDetail.mockResolvedValue({ worker: { fullName: 'Thợ A', approvalStatus: 'APPROVED', user: { phone: '0900' } }, summary: { ACTIVE: 2 },
    services: [{ id: 's', serviceName: 'Vệ sinh máy lạnh', status: 'ACTIVE' }], history: [{ id: 'h', action: 'REJECTED', serviceName: 'Bảo trì', note: 'Thiếu kinh nghiệm', createdAt: '2026-11-29T01:00:00Z', actor: { name: 'Admin' } }] });
});
afterEach(cleanup);

describe('Admin worker service review', () => {
  it('shows backend counts and the pending queue by default', async () => {
    render(<MemoryRouter><WorkerServiceRequestsPage /></MemoryRouter>);
    expect(await screen.findByText('Dịch vụ r1')).toBeTruthy();
    expect(screen.getByText('Chờ duyệt (9)')).toBeTruthy();
    expect(screen.getByText('Tất cả (14)')).toBeTruthy();
    expect(api.list).toHaveBeenCalledWith(expect.objectContaining({ status: 'PENDING' }));
  });

  it('approves with the version that was displayed', async () => {
    api.approve.mockResolvedValue({ changed: true });
    render(<MemoryRouter><WorkerServiceRequestsPage /></MemoryRouter>);
    fireEvent.click((await screen.findAllByText('Duyệt'))[0]);
    await waitFor(() => expect(api.approve).toHaveBeenCalledWith('r1', 3));
    expect(await screen.findByText('Đã duyệt "Dịch vụ r1".')).toBeTruthy();
  });

  it('requires a reason to reject and surfaces a concurrent-review conflict', async () => {
    api.reject.mockRejectedValue({ response: { status: 409, data: { message: 'Yêu cầu vừa được xử lý bởi người khác. Vui lòng tải lại.' } } });
    render(<MemoryRouter><WorkerServiceRequestsPage /></MemoryRouter>);
    fireEvent.click((await screen.findAllByText('Từ chối'))[0]);
    const confirm = screen.getByText('Xác nhận từ chối');
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Lý do từ chối *'), { target: { value: 'Chưa đủ kinh nghiệm' } });
    fireEvent.click(confirm);
    await waitFor(() => expect(api.reject).toHaveBeenCalledWith('r1', 'Chưa đủ kinh nghiệm', 3));
    expect(await screen.findByText(/xử lý bởi người khác/)).toBeTruthy();
  });

  it('bulk approves the checked pending requests and opens the worker history', async () => {
    api.bulkApprove.mockResolvedValue({ approved: 2, results: [{ ok: true }, { ok: true }] });
    render(<MemoryRouter><WorkerServiceRequestsPage /></MemoryRouter>);
    fireEvent.click(await screen.findByLabelText('Chọn tất cả yêu cầu chờ duyệt'));
    fireEvent.click(screen.getByText('Duyệt 2 yêu cầu'));
    await waitFor(() => expect(api.bulkApprove).toHaveBeenCalledWith(['r1', 'r2']));
    fireEvent.click(screen.getAllByText('Thợ A')[0]);
    expect(await screen.findByText(/Thiếu kinh nghiệm/)).toBeTruthy();
    expect(screen.getByText('Vệ sinh máy lạnh')).toBeTruthy();
  });
});


it('opens a selected worker queue and can return to all workers', async () => {
  render(<MemoryRouter initialEntries={['/admin/worker-services?workerId=w1']}><WorkerServiceRequestsPage /></MemoryRouter>);
  await waitFor(() => expect(api.list).toHaveBeenCalledWith(expect.objectContaining({ workerId: 'w1', status: 'PENDING' })));
  await waitFor(() => expect(api.workerDetail).toHaveBeenCalledWith('w1'));
  fireEvent.click(screen.getByText('Xem tất cả thợ'));
  await waitFor(() => expect(api.list).toHaveBeenLastCalledWith(expect.objectContaining({ workerId: '' })));
});

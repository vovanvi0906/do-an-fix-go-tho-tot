import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import SupportManagementPage from './SupportManagementPage';
import { adminSupportService } from '../services/adminSupport.service';

vi.mock('../../../services/socket/socketService', () => ({ socketService: { connect: vi.fn(), on: vi.fn(), off: vi.fn() } }));
vi.mock('../services/adminSupport.service', () => ({
  adminSupportService: { list: vi.fn(), detail: vi.fn(), reply: vi.fn(), updateStatus: vi.fn(), assign: vi.fn(), assignees: vi.fn() },
  errorMessage: (err) => err?.response?.data?.message || err.message,
}));

const row = { id: 't1', ticketCode: 'HT261130-ABCDE', subject: 'Chưa nhận thu nhập', category: 'PAYMENT', status: 'OPEN', requesterRole: 'WORKER',
  requester: { id: 'w1', name: 'Thợ A' }, order: { id: 'o1', code: '#ABCDEF12' }, assignedAdmin: null,
  createdAt: '2026-11-30T01:00:00Z', lastActivityAt: '2026-11-30T01:00:00Z' };
const detail = (over = {}) => ({ ticket: { ...row, description: 'Mô tả', attachments: [], histories: [], version: 0, ...over }, messages: [] });

beforeEach(() => {
  vi.clearAllMocks();
  adminSupportService.list.mockResolvedValue({ data: [row], pagination: { page: 1, totalPages: 1, total: 1 }, stats: { OPEN: 7, IN_PROGRESS: 2, RESOLVED: 1, CLOSED: 0 } });
  adminSupportService.assignees.mockResolvedValue({ data: [{ id: 'a1', name: 'Admin 1' }] });
  adminSupportService.detail.mockResolvedValue(detail());
});
afterEach(cleanup);

describe('Admin support desk', () => {
  it('shows backend stats (all rows, not just the page) and filters by clicking a stat', async () => {
    render(<SupportManagementPage />);
    await waitFor(() => expect(screen.getByText('HT261130-ABCDE')).toBeTruthy());
    expect(screen.getByText('7')).toBeTruthy();
    fireEvent.click(document.getElementById('support-stat-in_progress'));
    await waitFor(() => expect(adminSupportService.list).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'IN_PROGRESS', page: 1 })));
  });

  it('accepts a ticket with the version it was viewing', async () => {
    adminSupportService.updateStatus.mockResolvedValue(detail({ status: 'IN_PROGRESS', version: 1 }));
    render(<SupportManagementPage />);
    fireEvent.click(await screen.findByText('HT261130-ABCDE'));
    fireEvent.click(await screen.findByText('Tiếp nhận xử lý'));
    await waitFor(() => expect(adminSupportService.updateStatus).toHaveBeenCalledWith('t1', { status: 'IN_PROGRESS', note: undefined, expectedVersion: 0 }));
    expect(await screen.findByText('Đánh dấu đã giải quyết')).toBeTruthy();
  });

  it('requires a resolution note and surfaces a 409 from a concurrent admin', async () => {
    adminSupportService.detail.mockResolvedValue(detail({ status: 'IN_PROGRESS', version: 1 }));
    adminSupportService.updateStatus.mockRejectedValue({ response: { status: 409, data: { message: 'Yêu cầu vừa được cập nhật bởi người khác. Vui lòng tải lại.' } } });
    render(<SupportManagementPage />);
    fireEvent.click(await screen.findByText('HT261130-ABCDE'));
    fireEvent.click(await screen.findByText('Đánh dấu đã giải quyết'));
    const confirm = screen.getByText('Xác nhận');
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/Nội dung giải quyết/), { target: { value: 'Đã đối soát.' } });
    fireEvent.click(confirm);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText(/cập nhật bởi người khác/)).toBeTruthy();
    expect(adminSupportService.detail.mock.calls.length).toBeGreaterThan(1);
  });

  it('replies with a stable clientRequestId and disables replies when closed', async () => {
    adminSupportService.reply.mockResolvedValue({ message: { id: 'm1', body: 'Đang kiểm tra', createdAt: '2026-11-30T02:00:00Z', sender: { isStaff: true, displayName: 'Admin 1' } } });
    render(<SupportManagementPage />);
    fireEvent.click(await screen.findByText('HT261130-ABCDE'));
    fireEvent.change(await screen.findByLabelText('Phản hồi người gửi'), { target: { value: 'Đang kiểm tra' } });
    fireEvent.click(screen.getByLabelText('Gửi phản hồi'));
    await waitFor(() => expect(adminSupportService.reply).toHaveBeenCalledWith('t1', 'Đang kiểm tra', expect.any(String)));
    expect(await screen.findByText('Đang kiểm tra')).toBeTruthy();
    cleanup();
    adminSupportService.detail.mockResolvedValue(detail({ status: 'CLOSED' }));
    render(<SupportManagementPage />);
    fireEvent.click(await screen.findByText('HT261130-ABCDE'));
    expect(await screen.findByText('Yêu cầu đã đóng, không thể phản hồi.')).toBeTruthy();
  });
});

import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FaceReviewsPage from './FaceReviewsPage';
import { faceReviewService } from '../services/faceReviewService';

vi.mock('../services/faceReviewService', () => ({ faceReviewService: { workers: vi.fn(), pending: vi.fn(), approve: vi.fn(), reject: vi.fn() } }));
const worker = { id: 'worker-1', fullName: 'Thợ kiểm thử', user: { phone: '0900000000' } };
beforeEach(() => {
  vi.clearAllMocks();
  faceReviewService.workers.mockResolvedValue({ data: [worker], pagination: { total: 11, totalPages: 2 } });
  faceReviewService.pending.mockResolvedValue({ request: null });
});
afterEach(cleanup);
const open = (url = '/admin/face-reviews') => render(<MemoryRouter initialEntries={[url]}><FaceReviewsPage /></MemoryRouter>);

it('selects a real worker and loads only their pending enrollment', async () => {
  open();
  expect(faceReviewService.pending).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole('button', { name: /Thợ kiểm thử/ }));
  await screen.findByText(/Không có mẫu chờ đối chiếu/);
  expect(faceReviewService.pending).toHaveBeenCalledWith(worker.id, expect.any(AbortSignal));
});

it('opens the worker linked from their profile', async () => {
  open('/admin/face-reviews?workerId=worker-1');
  await screen.findByText(/Không có mẫu chờ đối chiếu/);
  expect(faceReviewService.pending).toHaveBeenCalledWith(worker.id, expect.any(AbortSignal));
});

it('searches from page one and paginates the server results', async () => {
  open();
  fireEvent.click(await screen.findByRole('button', { name: 'Sau' }));
  await waitFor(() => expect(faceReviewService.workers).toHaveBeenLastCalledWith({ search: '', page: 2 }, expect.any(AbortSignal)));
  fireEvent.change(screen.getByRole('textbox', { name: 'Tìm thợ' }), { target: { value: '0900000000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
  await waitFor(() => expect(faceReviewService.workers).toHaveBeenLastCalledWith({ search: '0900000000', page: 1 }, expect.any(AbortSignal)));
});

it('shows a list API failure and allows retry without showing demo workers', async () => {
  faceReviewService.workers.mockRejectedValueOnce(new Error('offline'));
  open();
  await screen.findByRole('alert');
  expect(screen.queryByRole('button', { name: /Thợ kiểm thử/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Làm mới danh sách thợ' }));
  await screen.findByRole('button', { name: /Thợ kiểm thử/ });
});

it('puts pending candidates first and labels failed status checks separately', async () => {
  faceReviewService.workers.mockResolvedValue({ data: [worker, { id: 'pending-worker', fullName: 'Thợ chờ duyệt' }, { id: 'error-worker', fullName: 'Thợ lỗi kết nối' }] });
  faceReviewService.pending.mockImplementation(async id => {
    if (id === 'error-worker') throw new Error('offline');
    return { request: id === 'pending-worker' ? { canApprove: true, expiresAt: new Date(Date.now() + 900000).toISOString() } : null };
  });
  open();
  const pending = await screen.findByRole('button', { name: /Thợ chờ duyệt/ });
  expect(pending.textContent).toContain('Chờ duyệt');
  expect(pending.closest('ul').firstElementChild.contains(pending)).toBe(true);
  expect(screen.getByRole('button', { name: /Thợ lỗi kết nối/ }).textContent).toContain('Chưa tải được trạng thái');
  expect(screen.getByRole('button', { name: /Thợ kiểm thử/ }).textContent).toContain('Không có mẫu chờ');
});

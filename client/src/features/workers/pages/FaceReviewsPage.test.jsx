import React from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FaceReviewsPage from './FaceReviewsPage';
import { faceReviewService } from '../services/faceReviewService';
import { useFaceReviewRealtime } from '../hooks/useFaceReviewRealtime';
vi.mock('../hooks/useFaceReviewRealtime', () => ({ useFaceReviewRealtime: vi.fn() }));
vi.mock('../services/faceReviewService', () => ({ faceReviewService: { list: vi.fn(), detail: vi.fn(), pending: vi.fn(), images: vi.fn(), approve: vi.fn(), reject: vi.fn() } }));
let liveChange;
const now = new Date().toISOString();
const worker = { id: 'worker-1', fullName: 'Thợ kiểm thử', user: { phone: '0900000000' }, status: 'VERIFIED', accountEligible: true,
  templateVersion: 3, submittedAt: now, reviewedAt: now, updatedAt: now, reviewedBy: { name: 'Admin kiểm thử' }, reason: 'Chân dung khớp và giấy tờ rõ' };
const stats = { ALL: 11, VERIFIED: 1, PENDING: 0, REJECTED: 0, WITHDRAWN: 0, NEEDS_ACTION: 0, NOT_ENROLLED: 10 };
const history = [{ id: 'audit-1', action: 'INITIAL_IDENTITY_APPROVED', actor: 'Admin kiểm thử', at: now, reason: worker.reason }];
beforeEach(() => {
  vi.clearAllMocks();
  useFaceReviewRealtime.mockImplementation(change => { liveChange = change; return true; });
  faceReviewService.list.mockImplementation(async ({ page }) => ({ data: [worker], stats, pagination: { page, total: 11, totalPages: 2 } }));
  faceReviewService.detail.mockResolvedValue({ worker, history, versions: [{ version: 3, createdAt: now, reviewedAt: now, deletedAt: null }] });
  faceReviewService.pending.mockResolvedValue({ request: null });
});
afterEach(cleanup);
const open = (url = '/admin/face-reviews') => render(<MemoryRouter initialEntries={[url]}><FaceReviewsPage /></MemoryRouter>);

it('shows actual verified status and opens persistent reviewer/history without fetching source images', async () => {
  open();
  fireEvent.click(await screen.findByRole('button', { name: 'Mở hồ sơ Thợ kiểm thử' }));
  await screen.findByText('Danh tính đã được xác thực');
  expect(screen.getAllByText('Admin kiểm thử').length).toBeGreaterThan(0);
  expect(screen.getAllByText(worker.reason).length).toBeGreaterThan(0);
  expect(screen.getByRole('region', { name: 'Lịch sử xử lý' })).toBeTruthy();
  expect(faceReviewService.pending).not.toHaveBeenCalled();
  expect(faceReviewService.images).not.toHaveBeenCalled();
});
it('retains the selected approved record after it leaves the pending queue', async () => {
  faceReviewService.list.mockResolvedValue({ data: [], stats, pagination: { page: 1, total: 0, totalPages: 1 } });
  open('/admin/face-reviews?status=PENDING&workerId=worker-1');
  await screen.findByText('Đã xử lý hết hàng chờ');
  await screen.findByText('Danh tính đã được xác thực');
  expect(faceReviewService.detail).toHaveBeenCalledWith('worker-1', expect.any(AbortSignal));
});
it('searches and filters on the server, resetting pagination to page one', async () => {
  open();
  const next = await screen.findByRole('button', { name: 'Sau' });
  await waitFor(() => expect(next.disabled).toBe(false)); fireEvent.click(next);
  await waitFor(() => expect(faceReviewService.list).toHaveBeenLastCalledWith({ search: '', status: 'ALL', page: 2 }, expect.any(AbortSignal)));
  fireEvent.change(screen.getByRole('textbox', { name: 'Tìm thợ' }), { target: { value: '0900000000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
  await waitFor(() => expect(faceReviewService.list).toHaveBeenLastCalledWith({ search: '0900000000', status: 'ALL', page: 1 }, expect.any(AbortSignal)));
  fireEvent.click(screen.getByRole('button', { name: 'Lọc chờ duyệt' }));
  await waitFor(() => expect(faceReviewService.list).toHaveBeenLastCalledWith({ search: '0900000000', status: 'PENDING', page: 1 }, expect.any(AbortSignal)));
});
it('reports API failure and retries without fabricating records', async () => {
  faceReviewService.list.mockRejectedValueOnce(new Error('offline')); open();
  await screen.findByRole('alert');
  expect(screen.queryByRole('button', { name: 'Mở hồ sơ Thợ kiểm thử' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Làm mới hồ sơ FaceID' }));
  await screen.findByRole('button', { name: 'Mở hồ sơ Thợ kiểm thử' });
});
it('preserves drafts for another worker event and replaces the current form with the approved result', async () => {
  const pendingWorker = { ...worker, status: 'PENDING', reviewedAt: null, expiresAt: new Date(Date.now() + 900000).toISOString() };
  faceReviewService.detail.mockResolvedValue({ worker: pendingWorker, history: [], versions: [] });
  faceReviewService.pending.mockResolvedValue({ request: { id: 'session', templateVersion: 3, createdAt: now, expiresAt: pendingWorker.expiresAt, canApprove: true } });
  open('/admin/face-reviews?workerId=worker-1');
  fireEvent.change(await screen.findByLabelText('Ghi chú đối chiếu'), { target: { value: 'Đang đối chiếu' } });
  act(() => liveChange({ workerId: 'other-worker', action: 'SUBMITTED' }));
  expect(screen.getByLabelText('Ghi chú đối chiếu').value).toBe('Đang đối chiếu');
  faceReviewService.detail.mockResolvedValue({ worker, history, versions: [] });
  faceReviewService.pending.mockResolvedValue({ request: null });
  act(() => liveChange({ workerId: 'worker-1', action: 'APPROVED' }));
  await screen.findByText('Danh tính đã được xác thực');
  expect(screen.queryByRole('checkbox')).toBeNull();
});
it('shows rejection reason and decision history after the candidate images are deleted', async () => {
  const rejected = { ...worker, status: 'REJECTED', reason: 'Ảnh giấy tờ bị lóa', reviewedAt: null, reviewedBy: null };
  faceReviewService.detail.mockResolvedValue({ worker: rejected, history: [{ id: 'reject', action: 'INITIAL_IDENTITY_REJECTED', at: now, actor: 'Admin kiểm thử', reason: rejected.reason }], versions: [] });
  open('/admin/face-reviews?workerId=worker-1');
  await screen.findByText('Hồ sơ đã bị từ chối');
  expect(screen.getAllByText('Ảnh giấy tờ bị lóa').length).toBe(2);
  expect(faceReviewService.images).not.toHaveBeenCalled();
});

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import FaceReviewPanel from './FaceReviewPanel';
import { faceReviewService } from '../services/faceReviewService';
vi.mock('../services/faceReviewService', () => ({ faceReviewService: { pending: vi.fn(), images: vi.fn(), approve: vi.fn(), reject: vi.fn() } }));
const candidate={id:'enrollment-session',kind:'ENROLLMENT',templateId:'candidate-template',templateVersion:1,createdAt:new Date().toISOString(),expiresAt:new Date(Date.now()+900000).toISOString(),evidenceDigest:'a'.repeat(64),canApprove:true};
beforeEach(()=>{vi.clearAllMocks();faceReviewService.pending.mockResolvedValue({request:candidate});});
afterEach(cleanup);
it('requires explicit supervision and binds approval to the server candidate digest',async()=>{
  faceReviewService.approve.mockResolvedValue({trusted:true});render(<FaceReviewPanel workerId="w1"/>);
  const approve=await screen.findByRole('button',{name:'Xác nhận mẫu tin cậy'});expect(approve.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Mã hồ sơ giám sát'),{target:{value:'case:unit'}});
  fireEvent.change(screen.getByLabelText('Ghi chú đối chiếu'),{target:{value:'Supervised synthetic test'}});
  expect(approve.disabled).toBe(true);fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.submit(approve.closest('form'));
  await waitFor(()=>expect(faceReviewService.approve).toHaveBeenCalledWith('w1',expect.objectContaining({requestId:candidate.id,evidenceDigest:candidate.evidenceDigest,reviewedIdentity:true,kind:'ENROLLMENT'})));
  await screen.findByText(/không cần duyệt lại từng đơn hoặc Daily FaceID/);
});
it('does not offer approval for an expired candidate',async()=>{
  faceReviewService.pending.mockResolvedValue({request:{...candidate,canApprove:false}});render(<FaceReviewPanel workerId="w1"/>);
  expect((await screen.findByRole('button',{name:'Xác nhận mẫu tin cậy'})).disabled).toBe(true);
  expect(faceReviewService.approve).not.toHaveBeenCalled();
});
it('blocks an expired deadline even if the loaded server flag was true',async()=>{
  faceReviewService.pending.mockResolvedValue({request:{...candidate,expiresAt:new Date(Date.now()-1000).toISOString()}});
  render(<FaceReviewPanel workerId="w1"/>);
  expect((await screen.findByRole('button',{name:'Xác nhận mẫu tin cậy'})).disabled).toBe(true);
  expect(screen.getByText(/Mẫu đã hết hạn hoặc thiếu ảnh đối chiếu/)).toBeTruthy();
});
it('reports unavailable API without fabricating a pending review',async()=>{
  faceReviewService.pending.mockRejectedValue(new Error('offline'));render(<FaceReviewPanel workerId="w1"/>);
  await screen.findByRole('alert');expect(screen.queryByRole('button',{name:'Xác nhận mẫu tin cậy'})).toBeNull();
});
it('ignores a delayed pending response after selecting another worker',async()=>{
  let finish;faceReviewService.pending.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  const ui=render(<FaceReviewPanel workerId="w1"/>);ui.rerender(<FaceReviewPanel workerId="w2"/>);
  await screen.findByText(/Mẫu phiên bản 1/);finish({request:{...candidate,templateVersion:99}});
  await waitFor(()=>expect(screen.queryByText(/Mẫu phiên bản 99/)).toBeNull());
});
it('rejects and deletes only the current pending candidate',async()=>{
  faceReviewService.reject.mockResolvedValue({candidateDeleted:true});render(<FaceReviewPanel workerId="w1"/>);
  const reject=await screen.findByRole('button',{name:'Từ chối và xóa mẫu chờ'});expect(reject.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Ghi chú đối chiếu'),{target:{value:'Synthetic mismatch'}});fireEvent.click(reject);
  await waitFor(()=>expect(faceReviewService.reject).toHaveBeenCalledWith('w1',{requestId:candidate.id,reason:'Synthetic mismatch'}));
  await screen.findByText(/Đã từ chối và xóa mẫu chờ/);
});
it('requires both images to display before remote approval and removes manual reference entry', async () => {
  const request = { ...candidate, reviewMethod: 'REMOTE_IMAGES', evidenceAvailable: true };
  faceReviewService.pending.mockResolvedValue({ request });
  faceReviewService.images.mockResolvedValue({ requestId: request.id, selfie: 'data:image/jpeg;base64,selfie', identityDocument: 'data:image/jpeg;base64,document' });
  faceReviewService.approve.mockResolvedValue({ trusted: true });
  render(<FaceReviewPanel workerId="w1" />);
  const approve = await screen.findByRole('button', { name: 'Xác nhận mẫu tin cậy' });
  expect(screen.queryByLabelText('Mã hồ sơ giám sát')).toBeNull();
  expect(screen.getByRole('checkbox').disabled).toBe(true);
  fireEvent.load(screen.getByAltText('Ảnh khuôn mặt từ lượt đăng ký'));
  expect(screen.getByRole('checkbox').disabled).toBe(true);
  fireEvent.load(screen.getByAltText('Giấy tờ có chân dung'));
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.change(screen.getByLabelText('Ghi chú đối chiếu'), { target: { value: 'Đã đối chiếu hai ảnh kiểm thử' } });
  expect(approve.disabled).toBe(false);
  fireEvent.submit(approve.closest('form'));
  await waitFor(() => expect(faceReviewService.approve).toHaveBeenCalledWith('w1', expect.objectContaining({ reviewedImages: true, requestId: request.id, evidenceDigest: request.evidenceDigest })));
  await waitFor(() => expect(screen.queryByAltText('Ảnh khuôn mặt từ lượt đăng ký')).toBeNull());
});
it('fails closed when remote evidence cannot be loaded', async () => {
  faceReviewService.pending.mockResolvedValue({ request: { ...candidate, reviewMethod: 'REMOTE_IMAGES', evidenceAvailable: true } });
  faceReviewService.images.mockRejectedValue(new Error('offline'));
  render(<FaceReviewPanel workerId="w1" />);
  await screen.findByRole('alert');
  expect(screen.getByRole('checkbox').disabled).toBe(true);
  expect(screen.getByRole('button', { name: 'Xác nhận mẫu tin cậy' }).disabled).toBe(true);
});
it('preserves the review draft on metadata reconciliation when the candidate is unchanged', async () => {
  const ui = render(<FaceReviewPanel workerId="w1" />);
  const note = await screen.findByLabelText('Ghi chú đối chiếu');
  fireEvent.change(note, { target: { value: 'Đang đối chiếu' } });
  fireEvent.click(screen.getByRole('checkbox'));
  ui.rerender(<FaceReviewPanel workerId="w1" syncRevision={1} />);
  await waitFor(() => expect(faceReviewService.pending).toHaveBeenCalledTimes(2));
  expect(screen.getByLabelText('Ghi chú đối chiếu').value).toBe('Đang đối chiếu');
  expect(screen.getByRole('checkbox').checked).toBe(true);
});

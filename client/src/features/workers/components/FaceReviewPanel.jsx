import React, { useEffect, useRef, useState } from 'react';
import { faceReviewService } from '../services/faceReviewService';

export default function FaceReviewPanel({ workerId }) {
  const [request, setRequest] = useState(null), [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [reference, setReference] = useState(''), [reason, setReason] = useState('');
  const [witnessed, setWitnessed] = useState(false), [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const generation = useRef(0);
  useEffect(() => {
    const attempt = ++generation.current, controller = new AbortController();
    setLoading(true); setRequest(null); setError(''); setNotice('');
    setWitnessed(false); setReference(''); setReason(''); setBusy(false);
    faceReviewService.pending(workerId, controller.signal)
      .then(result => { if (attempt === generation.current) setRequest(result.request); })
      .catch(e => { if (attempt === generation.current && !controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được mẫu chờ đối chiếu.'); })
      .finally(() => { if (attempt === generation.current) setLoading(false); });
    return () => { ++generation.current; controller.abort(); };
  }, [workerId, revision]);
  const approve = async event => {
    event.preventDefault();
    if (busy || !request?.canApprove || !witnessed || !reference.trim() || !reason.trim()) return;
    const attempt = generation.current; setBusy(true); setError('');
    try {
      await faceReviewService.approve(workerId, { requestId: request.id, kind: request.kind,
        reviewedIdentity: true, evidenceReference: reference.trim(), evidenceDigest: request.evidenceDigest,
        reason: reason.trim(), expiresAt: request.expiresAt });
      if (attempt === generation.current) {
        setRequest(null); setWitnessed(false);
        setNotice('Đã xác nhận danh tính cho mẫu đăng ký. Thợ xác thực riêng theo đơn tại ARRIVED; không cần duyệt lại từng đơn hoặc Daily FaceID.');
      }
    } catch (e) { if (attempt === generation.current) setError(e.response?.data?.message || 'Chưa xác nhận được mẫu.'); }
    finally { if (attempt === generation.current) setBusy(false); }
  };
  const reject = async () => {
    if (busy || !request || !reason.trim()) return;
    const attempt = generation.current; setBusy(true); setError('');
    try {
      await faceReviewService.reject(workerId, { requestId: request.id, reason: reason.trim() });
      if (attempt === generation.current) { setRequest(null); setNotice('Đã từ chối và xóa mẫu chờ. Thợ có thể đăng ký lại trong lượt có giám sát.'); }
    } catch (e) { if (attempt === generation.current) setError(e.response?.data?.message || 'Chưa từ chối được mẫu.'); }
    finally { if (attempt === generation.current) setBusy(false); }
  };
  return <section aria-label="Đối chiếu danh tính FaceID" className="space-y-2 rounded-xl border p-4">
    <h3 className="text-sm font-semibold">Đối chiếu danh tính lần đăng ký đầu</h3>
    <p className="text-xs">Chỉ xác nhận khi đã trực tiếp giám sát lượt đăng ký này và đối chiếu người đăng ký với giấy tờ hợp lệ. Duyệt hồ sơ nghề nghiệp không thay bước này.</p>
    <button type="button" disabled={busy || loading} onClick={() => setRevision(value => value + 1)}>Tải lại mẫu chờ</button>
    {loading ? <p>Đang tải mẫu chờ…</p> : request ? <form onSubmit={approve} className="space-y-2">
      <p>Mẫu phiên bản {request.templateVersion} — đăng ký lúc {new Date(request.createdAt).toLocaleString('vi-VN')}</p>
      {!request.canApprove ? <p role="status">Lượt này không còn đủ điều kiện xác nhận. Từ chối mẫu chờ hoặc hướng dẫn thợ thu hồi và đăng ký lại có giám sát.</p> : null}
      <label className="block">Mã hồ sơ giám sát (không nhập số giấy tờ)<input aria-label="Mã hồ sơ giám sát" required pattern="[a-zA-Z0-9:_-]{1,110}" maxLength={110} value={reference} onChange={e => setReference(e.target.value)} /></label>
      <label className="block">Ghi chú đối chiếu<input aria-label="Ghi chú đối chiếu" required maxLength={160} value={reason} onChange={e => setReason(e.target.value)} /></label>
      <label className="block"><input type="checkbox" checked={witnessed} onChange={e => setWitnessed(e.target.checked)} />Tôi đã giám sát đúng lượt đăng ký này và đối chiếu danh tính ban đầu</label>
      <button type="submit" disabled={busy || !request.canApprove || !witnessed || !reference.trim() || !reason.trim()}>Xác nhận mẫu tin cậy</button>
      <button type="button" disabled={busy || !reason.trim()} onClick={reject}>Từ chối và xóa mẫu chờ</button>
    </form> : <p>{notice || 'Không có mẫu chờ đối chiếu. Bước này không cấp bằng chứng theo đơn.'}</p>}
    {error ? <p role="alert">{typeof error === 'string' ? error : 'Chưa xử lý được yêu cầu.'}</p> : null}
  </section>;
}

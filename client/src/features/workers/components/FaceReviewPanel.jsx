import React, { useEffect, useRef, useState } from 'react';
import { faceReviewService } from '../services/faceReviewService';
import Skeleton from '../../../components/ui/Skeleton';

const fieldClass = 'mt-1 block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50';
const buttonClass = 'rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

const fingerprint = request => JSON.stringify(request ? [request.id, request.templateId, request.templateVersion, request.evidenceDigest, request.canApprove, request.evidenceAvailable, request.expiresAt] : null);

export default function FaceReviewPanel({ workerId, onReviewed, externalRevision = 0, syncRevision = 0 }) {
  const [request, setRequest] = useState(null), [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [reference, setReference] = useState(''), [reason, setReason] = useState('');
  const [witnessed, setWitnessed] = useState(false), [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const [images, setImages] = useState(null), [imagesLoaded, setImagesLoaded] = useState({}), [zoom, setZoom] = useState(null);
  const generation = useRef(0);
  const latest = useRef(null);
  latest.current = { request, loading, busy };
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const secondsLeft = request ? Math.max(0, Math.ceil((new Date(request.expiresAt).getTime() - now) / 1000)) : 0;
  const remaining = secondsLeft >= 3600 ? `${Math.floor(secondsLeft / 3600)} giờ ${Math.floor(secondsLeft % 3600 / 60)} phút` : `${Math.floor(secondsLeft / 60)} phút ${secondsLeft % 60} giây`;
  const remote = request?.reviewMethod === 'REMOTE_IMAGES';
  const imagesReady = !remote || !!images && imagesLoaded.selfie && imagesLoaded.identityDocument;
  const canApprove = request?.canApprove && secondsLeft > 0;
  const referenceValid = /^[a-zA-Z0-9:_-]{1,110}$/.test(reference.trim());
  const blocker = !canApprove ? 'Mẫu đã hết hạn hoặc thiếu ảnh đối chiếu. Hãy từ chối và đề nghị thợ đăng ký lại.'
    : !imagesReady ? 'Cần tải và xem đủ ảnh khuôn mặt, ảnh giấy tờ trước khi duyệt.'
    : !witnessed ? remote ? 'Xem hai ảnh và đánh dấu xác nhận đã đối chiếu danh tính.' : 'Đánh dấu xác nhận đã trực tiếp đối chiếu người đăng ký với giấy tờ.'
    : !remote && !referenceValid ? 'Nhập mã biên bản đối chiếu hợp lệ để lưu dấu vết phê duyệt.'
    : !reason.trim() ? 'Thêm ghi chú kết quả đối chiếu để hoàn tất.' : '';
  useEffect(() => {
    const attempt = ++generation.current, controller = new AbortController();
    setLoading(true); setRequest(null); setError(''); setNotice(''); setImages(null); setImagesLoaded({}); setZoom(null);
    setWitnessed(false); setReference(''); setReason(''); setBusy(false);
    faceReviewService.pending(workerId, controller.signal)
      .then(async result => {
        if (attempt !== generation.current) return;
        setRequest(result.request);
        if (result.request?.reviewMethod === 'REMOTE_IMAGES' && result.request.evidenceAvailable) {
          const media = await faceReviewService.images(workerId, result.request.id, controller.signal);
          if (attempt === generation.current && media.requestId === result.request.id) setImages(media);
        }
      })
      .catch(e => { if (attempt === generation.current && !controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được mẫu chờ đối chiếu.'); })
      .finally(() => { if (attempt === generation.current) setLoading(false); });
    return () => { ++generation.current; controller.abort(); };
  }, [workerId, revision, externalRevision]);
  useEffect(() => {
    // Reconnect/periodic reconciliation preserves the draft when the same candidate is still valid.
    if (latest.current.loading || latest.current.busy) return;
    const controller = new AbortController(), attempt = generation.current;
    faceReviewService.pending(workerId, controller.signal).then(result => {
      if (!controller.signal.aborted && attempt === generation.current &&
          fingerprint(result.request) !== fingerprint(latest.current.request)) setRevision(value => value + 1);
    }).catch(() => { /* Keep the last view; writes still check authority and binding on the server. */ });
    return () => controller.abort();
  }, [workerId, syncRevision]);
  useEffect(() => {
    if (request && secondsLeft === 0) { setImages(null); setImagesLoaded({}); setWitnessed(false); setZoom(null); }
  }, [request, secondsLeft]);
  const approve = async event => {
    event.preventDefault();
    if (busy || !canApprove || !imagesReady || !witnessed || (!remote && !referenceValid) || !reason.trim()) return;
    const attempt = generation.current; setBusy(true); setError('');
    try {
      await faceReviewService.approve(workerId, { requestId: request.id, kind: request.kind,
        reviewedIdentity: true, ...(remote ? { reviewedImages: true } : { evidenceReference: reference.trim() }), evidenceDigest: request.evidenceDigest,
        reason: reason.trim(), expiresAt: request.expiresAt });
      if (attempt === generation.current) {
        setRequest(null); setWitnessed(false); setImages(null); setImagesLoaded({}); setZoom(null);
        setNotice('Đã xác nhận danh tính cho mẫu đăng ký. Thợ xác thực riêng theo đơn tại ARRIVED; không cần duyệt lại từng đơn hoặc Daily FaceID.');
        onReviewed?.();
      }
    } catch (e) { if (attempt === generation.current) setError(e.response?.data?.message || 'Chưa xác nhận được mẫu.'); }
    finally { if (attempt === generation.current) setBusy(false); }
  };
  const reject = async () => {
    if (busy || !request || !reason.trim()) return;
    const attempt = generation.current; setBusy(true); setError('');
    try {
      await faceReviewService.reject(workerId, { requestId: request.id, reason: reason.trim() });
      if (attempt === generation.current) { setRequest(null); setImages(null); setImagesLoaded({}); setZoom(null); setNotice('Đã từ chối và xóa mẫu chờ cùng ảnh đối chiếu. Thợ có thể đăng ký lại.'); onReviewed?.(); }
    } catch (e) { if (attempt === generation.current) setError(e.response?.data?.message || 'Chưa từ chối được mẫu.'); }
    finally { if (attempt === generation.current) setBusy(false); }
  };
  return <section aria-label="Đối chiếu danh tính FaceID" className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Duyệt mẫu khuôn mặt</h3>
      <button className={buttonClass} type="button" disabled={busy || loading} onClick={() => setRevision(value => value + 1)}>Tải lại mẫu chờ</button></div>
    {loading ? <div role="status" aria-label="Đang tải mẫu chờ" className="space-y-3"><Skeleton className="h-12 w-full" /><Skeleton className="h-24 w-full" /></div> : request ? <form onSubmit={approve} className="space-y-4 text-sm">
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-3 text-amber-900 dark:text-amber-200 space-y-1">
        <p className="font-semibold">{canApprove ? `Chờ duyệt · Còn ${remaining}` : 'Không thể duyệt mẫu này'}</p>
        <p>Mẫu phiên bản {request.templateVersion} — đăng ký lúc {new Date(request.createdAt).toLocaleString('vi-VN')}</p>
        <p>Hạn đối chiếu: {new Date(request.expiresAt).toLocaleString('vi-VN')}</p>
      </div>
      {remote && <div className="grid gap-4 md:grid-cols-2">
        {[['selfie', 'Ảnh khuôn mặt từ lượt đăng ký'], ['identityDocument', 'Giấy tờ có chân dung']].map(([key, title]) => <figure key={key} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
          <figcaption className="px-3 py-2 text-sm font-semibold bg-slate-50 dark:bg-slate-950">{title}</figcaption>
          {images?.[key] ? <button type="button" className="block w-full bg-slate-100 dark:bg-slate-950 p-2" onClick={() => setZoom(key)} aria-label={`Phóng to ${title.toLowerCase()}`}>
            <img src={images[key]} alt={title} className="h-64 w-full object-contain" onLoad={() => setImagesLoaded(value => ({ ...value, [key]: true }))} onError={() => setImagesLoaded(value => ({ ...value, [key]: false }))} />
            <span className="text-xs text-slate-500">Bấm để phóng to</span>
          </button> : <p className="p-6 text-sm text-slate-500">Không có ảnh khả dụng. Cần đăng ký lại kèm giấy tờ.</p>}
        </figure>)}
      </div>}
      <div className="space-y-2">
        <h4 className="font-semibold">1. Đối chiếu người đăng ký</h4>
        <p className="text-slate-500 dark:text-slate-400">{remote ? 'So sánh khuôn mặt trong hai ảnh, kiểm tra chân dung, họ tên và độ rõ của giấy tờ. Nếu khác người, ảnh mờ hoặc nghi ngờ giấy tờ, hãy từ chối và ghi lý do. Ảnh được xóa sau quyết định hoặc tối đa 24 giờ.' : 'Kiểm tra người thật và giấy tờ trong đúng lượt đăng ký này.'}</p>
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4"><input className="mt-1 h-4 w-4 accent-emerald-600" disabled={busy || !canApprove || !imagesReady} type="checkbox" checked={witnessed} onChange={e => setWitnessed(e.target.checked)} />{remote ? 'Tôi đã xem đủ hai ảnh và xác nhận người đăng ký khớp với chân dung trên giấy tờ' : 'Tôi đã giám sát đúng lượt đăng ký này và đối chiếu danh tính ban đầu'}</label>
      </div>
      <div className="space-y-3">
        <h4 className="font-semibold">2. Ghi nhận kết quả đối chiếu</h4>
        {!remote && <><label className="block">Mã biên bản đối chiếu<input className={fieldClass} disabled={busy || !canApprove} aria-label="Mã hồ sơ giám sát" aria-describedby="face-reference-help" placeholder="Nhập mã biên bản đã lập" required pattern="[a-zA-Z0-9:_-]{1,110}" maxLength={110} value={reference} onChange={e => setReference(e.target.value)} /></label>
        <p id="face-reference-help" className="text-xs text-slate-500">Mã dùng để tra lại biên bản của lượt giám sát. Dùng chữ không dấu, số, dấu : _ hoặc -. Không nhập số CCCD.</p></>}
        <label className="block">Ghi chú đối chiếu<input className={fieldClass} disabled={busy} aria-label="Ghi chú đối chiếu" placeholder="Ghi kết quả đối chiếu hoặc lý do từ chối" required maxLength={160} value={reason} onChange={e => setReason(e.target.value)} /></label>
        {remote && <div className="flex flex-wrap gap-2">{['Chân dung khớp, giấy tờ rõ và đầy đủ', 'Chân dung không khớp giấy tờ', 'Ảnh giấy tờ mờ hoặc lóa', 'Ảnh giấy tờ bị mất góc'].map(note => <button key={note} type="button" disabled={busy} onClick={() => setReason(note)} className="rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-500 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300">{note}</button>)}</div>}
      </div>
      <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
        <h4 className="font-semibold">3. Hoàn tất xét duyệt</h4>
        {blocker && <p id="face-review-blocker" role="status" className="text-sm text-amber-700 dark:text-amber-300">{blocker}</p>}
      <div className="flex flex-wrap gap-2">
        <button className={`${buttonClass} bg-emerald-600 text-white hover:bg-emerald-500`} type="submit" aria-describedby={blocker ? 'face-review-blocker' : undefined} disabled={busy || !canApprove || !imagesReady || !witnessed || (!remote && !referenceValid) || !reason.trim()}>Xác nhận mẫu tin cậy</button>
        <button className={`${buttonClass} text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30`} type="button" disabled={busy || !reason.trim()} onClick={reject}>Từ chối và xóa mẫu chờ</button>
      </div>
      <p className="text-xs text-slate-500">Từ chối sẽ xóa mẫu chờ. Thợ cần đăng ký lại; hãy ghi rõ lý do ở trên.</p>
      </div>
    </form> : !error ? <p role="status" className="rounded-xl bg-slate-50 dark:bg-slate-950 p-4 text-sm">{notice || 'Không có mẫu chờ đối chiếu. Bước này không cấp bằng chứng theo đơn.'}</p> : null}
    {error ? <p role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/30 p-3 text-sm text-rose-700 dark:text-rose-300">{typeof error === 'string' ? error : 'Chưa xử lý được yêu cầu.'}</p> : null}
    {zoom && images?.[zoom] && <div role="dialog" aria-modal="true" aria-label="Ảnh đối chiếu phóng to" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-5" onKeyDown={event => { if (event.key === 'Escape') setZoom(null); }}>
      <button autoFocus type="button" className={`${buttonClass} bg-white text-slate-900`} onClick={() => setZoom(null)}>Đóng ảnh phóng to</button>
      <img src={images[zoom]} alt={zoom === 'selfie' ? 'Khuôn mặt đăng ký' : 'Giấy tờ có chân dung'} className="max-h-[85vh] max-w-full object-contain" />
    </div>}
  </section>;
}

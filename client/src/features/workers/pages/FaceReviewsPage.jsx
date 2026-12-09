import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ScanFace, Search, RefreshCw } from 'lucide-react';
import Skeleton from '../../../components/ui/Skeleton';
import FaceReviewPanel from '../components/FaceReviewPanel';
import { faceReviewService } from '../services/faceReviewService';

const buttonClass = 'rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40';

export default function FaceReviewsPage() {
  const [params, setParams] = useSearchParams();
  const workerId = params.get('workerId') || '';
  const [search, setSearch] = useState(''), [query, setQuery] = useState('');
  const [page, setPage] = useState(1), [revision, setRevision] = useState(0);
  const [reviews, setReviews] = useState({}), [checking, setChecking] = useState(false);
  const [data, setData] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setData(null); setReviews({}); setChecking(true);
    faceReviewService.workers({ search: query, page }, controller.signal)
      .then(async result => {
        if (controller.signal.aborted) return;
        setData(result);
        const statuses = await Promise.all((result.data || []).map(async worker => {
          try {
            const review = await faceReviewService.pending(worker.id, controller.signal);
            return [worker.id, { request: review.request }];
          } catch { return [worker.id, { error: true }]; }
        }));
        if (!controller.signal.aborted) setReviews(Object.fromEntries(statuses));
      })
      .catch(() => { if (!controller.signal.aborted) setError('Không tải được danh sách thợ. Vui lòng thử lại.'); })
      .finally(() => { if (!controller.signal.aborted) { setLoading(false); setChecking(false); } });
    return () => controller.abort();
  }, [query, page, revision]);

  const workers = [...(data?.data || [])].sort((a, b) => Number(Boolean(reviews[b.id]?.request)) - Number(Boolean(reviews[a.id]?.request)));
  const pendingCount = workers.filter(worker => reviews[worker.id]?.request).length;
  const status = worker => {
    const review = reviews[worker.id];
    if (!review) return 'Đang kiểm tra…';
    if (review.error) return 'Chưa tải được trạng thái';
    if (!review.request) return 'Không có mẫu chờ';
    return review.request.canApprove && new Date(review.request.expiresAt) > new Date() ? 'Chờ duyệt' : 'Cần đăng ký lại';
  };
  const selected = workers.find(worker => worker.id === workerId);
  return <div className="space-y-4 overflow-y-auto min-h-0 p-1">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex gap-3">
        <span className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400"><ScanFace size={24} /></span>
        <div><h1 className="text-xl font-bold">Duyệt xác thực FaceID</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Đối chiếu danh tính và xác nhận mẫu khuôn mặt lần đăng ký đầu của thợ.</p></div>
      </div>
      <Link to="/admin/workers" className={buttonClass}>Quản lý thợ</Link>
    </header>
    <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[360px_minmax(0,1fr)]">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4" aria-label="Chọn thợ đối chiếu">
        <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Danh sách thợ</h2><span className="rounded-full bg-amber-500/10 px-2 py-1 text-xs text-amber-700 dark:text-amber-300">{checking ? 'Đang kiểm tra…' : `${pendingCount} mẫu chờ trong trang`}</span></div>
        <form className="flex flex-wrap gap-2" onSubmit={event => { event.preventDefault(); setPage(1); setQuery(search.trim()); setRevision(value => value + 1); }}>
          <label className="flex w-full min-w-0 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3">
            <Search size={16} className="text-slate-400" />
            <input aria-label="Tìm thợ" placeholder="Tên, email hoặc số điện thoại" value={search} onChange={event => setSearch(event.target.value)} className="w-full bg-transparent py-2 text-sm outline-none" />
          </label>
          <button className={`${buttonClass} flex-1`} type="submit">Tìm kiếm</button>
          <button className={buttonClass} type="button" aria-label="Làm mới danh sách thợ" onClick={() => setRevision(value => value + 1)}><RefreshCw size={16} /></button>
        </form>
        {loading ? <div role="status" aria-label="Đang tải danh sách thợ" className="space-y-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>
          : error ? <p role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300">{error}</p>
          : workers.length ? <ul className="space-y-2">{workers.map(worker => <li key={worker.id}>
            <button type="button" aria-pressed={workerId === worker.id} onClick={() => setParams({ workerId: worker.id })}
              className={`w-full rounded-xl border p-3 text-left transition-colors ${workerId === worker.id ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}>
              <span className="flex items-center gap-2"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">{worker.fullName?.charAt(0) || 'T'}</span><span className="text-sm font-semibold">{worker.fullName || 'Thợ chưa đặt tên'}</span></span>
              <span className="mt-1 block break-all text-xs text-slate-500 dark:text-slate-400">{worker.user?.phone || worker.user?.email || worker.id}</span>
              <span className={`mt-2 inline-block rounded-md px-2 py-1 text-xs ${reviews[worker.id]?.request ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>{status(worker)}</span>
            </button>
          </li>)}</ul> : <p className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500">Không tìm thấy thợ đã duyệt hồ sơ.</p>}
        {data && <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>Trang {page}/{data.pagination?.totalPages || 1} · {data.pagination?.total ?? workers.length} thợ</span>
          <div className="flex gap-2"><button type="button" className={buttonClass} disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Trước</button>
            <button type="button" className={buttonClass} disabled={page >= (data.pagination?.totalPages || 1)} onClick={() => setPage(value => value + 1)}>Sau</button></div>
        </div>}
      </section>
      <div className="min-w-0 space-y-3">
        {workerId ? <>
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4"><p className="text-xs text-slate-500 mb-1">ĐANG ĐỐI CHIẾU</p><h2 className="text-xl font-bold">{selected?.fullName || 'Hồ sơ được chọn'}</h2><p className="mt-1 text-sm text-slate-500">{selected?.user?.phone || selected?.user?.email}</p></div>
          <FaceReviewPanel key={workerId} workerId={workerId} onReviewed={() => setReviews(value => ({ ...value, [workerId]: { request: null } }))} />
        </> : <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 py-16 px-6 text-center">
          <ScanFace className="mb-4 text-emerald-500" size={36} /><h2 className="font-semibold">Chọn thợ để duyệt xác thực</h2><p className="mt-2 text-sm text-slate-500">Các mẫu đang chờ được đưa lên đầu danh sách. Chọn thợ có nhãn “Chờ duyệt” để bắt đầu.</p>
        </div>}
      </div>
    </div>
  </div>;
}

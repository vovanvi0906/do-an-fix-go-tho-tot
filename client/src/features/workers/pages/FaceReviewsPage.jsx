import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ScanFace,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ArrowUpRight,
  XCircle,
} from 'lucide-react';
import Skeleton from '../../../components/ui/Skeleton';
import { faceReviewService } from '../services/faceReviewService';
import { useFaceReviewRealtime } from '../hooks/useFaceReviewRealtime';
import FaceStatusBadge, {
  FACE_STATUSES,
  faceDate,
} from '../components/FaceStatusBadge';
import FaceReviewDetail from '../components/FaceReviewDetail';

const buttonClass =
  'rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40';
const cards = [
  {
    key: 'PENDING',
    icon: Clock3,
    hint: 'Ưu tiên hồ sơ sắp hết hạn',
    color: 'text-amber-600 dark:text-amber-300',
  },
  {
    key: 'VERIFIED',
    icon: CheckCircle2,
    hint: 'Danh tính đang được tin cậy',
    color: 'text-emerald-600 dark:text-emerald-300',
  },
  {
    key: 'NEEDS_ACTION',
    icon: AlertCircle,
    hint: 'Thiếu ảnh, hết hạn hoặc mất đồng ý',
    color: 'text-orange-600 dark:text-orange-300',
  },
  {
    key: 'REJECTED',
    icon: XCircle,
    hint: 'Đã lưu lý do và lịch sử xử lý',
    color: 'text-rose-600 dark:text-rose-300',
  },
];
export default function FaceReviewsPage() {
  const [params, setParams] = useSearchParams();
  const workerId = params.get('workerId') || '';
  const filter = FACE_STATUSES[params.get('status')]
    ? params.get('status')
    : 'ALL';
  const [search, setSearch] = useState(''),
    [query, setQuery] = useState('');
  const [page, setPage] = useState(1),
    [revision, setRevision] = useState(0);
  const [data, setData] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  const [reviewRevision, setReviewRevision] = useState(0),
    [syncRevision, setSyncRevision] = useState(0);
  const [liveNotice, setLiveNotice] = useState('');
  const connected = useFaceReviewRealtime(
    (event) => {
      setRevision((value) => value + 1);
      if (event.workerId === workerId) {
        setReviewRevision((value) => value + 1);
        setLiveNotice(
          {
            SUBMITTED: 'Thợ vừa gửi hồ sơ mới. Đã tải lại phiên đăng ký.',
            APPROVED:
              'Đã duyệt xác thực. Kết quả được lưu trong hồ sơ bên dưới.',
            REJECTED: 'Đã từ chối hồ sơ và lưu lý do xử lý.',
            WITHDRAWN: 'Thợ đã thu hồi mẫu. Hồ sơ và lịch sử đã được cập nhật.',
            EXPIRED: 'Ảnh đối chiếu đã hết hạn. Hồ sơ cần đăng ký lại.',
          }[event.action] || 'Hồ sơ đã được cập nhật.',
        );
      }
    },
    () => {
      setRevision((value) => value + 1);
      setSyncRevision((value) => value + 1);
    },
  );
  useEffect(() => setLiveNotice(''), [workerId]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    faceReviewService
      .list({ search: query, status: filter, page }, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData({ ...result, scope: JSON.stringify([query, filter, page]) });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            'Không tải được danh sách hồ sơ xác thực. Vui lòng thử lại.',
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, filter, page, revision]);
  const selectFilter = (status) => {
    setPage(1);
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.set('status', status);
      return next;
    });
  };
  const selectWorker = (id) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set('workerId', id);
      else next.delete('workerId');
      return next;
    });
  const queue = () => {
    setPage(1);
    setParams({ status: 'PENDING' });
  };
  const currentData = data?.scope === JSON.stringify([query, filter, page]) ? data : null;
  const workers = currentData?.data || [],
    stats = data?.stats || {},
    pagination = currentData?.pagination;
  return (
    <div className="min-h-0 space-y-5 overflow-y-auto p-1">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-600 dark:text-indigo-300">
            <ScanFace size={24} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-bold tracking-tight">
                Quản lý xác thực FaceID
              </h1>
              <span
                role="status"
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] ${connected ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {connected ? 'Trực tiếp' : 'Đang kết nối lại'}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Xét duyệt danh tính, theo dõi kết quả và tra cứu lịch sử của từng
              thợ.
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Toàn bộ đối tác</p>
          <p className="mt-1 text-lg font-bold">
            {data ? `${stats.ALL ?? 0} thợ` : '—'}
          </p>
        </div>
      </header>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(({ key, icon: Icon, hint, color }) => (
          <button
            type="button"
            key={key}
            aria-label={`Lọc ${FACE_STATUSES[key].label.toLowerCase()}`}
            aria-pressed={filter === key}
            onClick={() => selectFilter(key)}
            className={`rounded-2xl border p-4 text-left transition-colors ${filter === key ? 'border-indigo-400 dark:border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'}`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {FACE_STATUSES[key].label}
              </p>
              <Icon className={color} size={18} />
            </div>
            <p
              className={`mt-3 text-3xl font-semibold tracking-tight ${color}`}
            >
              {data ? stats[key] || 0 : '—'}
            </p>
            <p className="mt-2 text-[11px] text-slate-500">{hint}</p>
          </button>
        ))}
      </div>
      <div
        className={`grid items-start gap-5 ${workerId ? 'xl:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]' : ''}`}
      >
        <section
          aria-label="Danh sách hồ sơ FaceID"
          className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800"
        >
          <div className="border-b border-slate-200 dark:border-slate-800 p-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold">
                  {filter === 'PENDING'
                    ? 'Hàng chờ xét duyệt'
                    : 'Danh sách hồ sơ'}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {filter === 'PENDING'
                    ? 'Sắp hết hạn được đưa lên trước. Chọn hồ sơ để xem hai ảnh.'
                    : 'Hồ sơ đã xử lý tiếp tục được lưu theo trạng thái thực tế.'}
                </p>
              </div>
              <button
                type="button"
                className={buttonClass}
                aria-label="Làm mới hồ sơ FaceID"
                onClick={() => {
                  setRevision((value) => value + 1);
                  setSyncRevision((value) => value + 1);
                }}
              >
                <RefreshCw size={15} />
              </button>
            </div>
            <div
              className="flex flex-wrap gap-1"
              role="group"
              aria-label="Lọc trạng thái hồ sơ"
            >
              {Object.entries(FACE_STATUSES).map(([key, item]) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={filter === key}
                  onClick={() => selectFilter(key)}
                  className={`rounded-lg px-2.5 py-2 text-[11px] font-medium ${filter === key ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                >
                  {item.label}{' '}
                  <span className="ml-1 opacity-60">{stats[key] ?? '—'}</span>
                </button>
              ))}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setPage(1);
                setQuery(search.trim());
                setRevision((value) => value + 1);
              }}
            >
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3">
                <Search size={16} className="shrink-0 text-slate-400" />
                <input
                  aria-label="Tìm thợ"
                  maxLength={100}
                  placeholder="Tìm tên, số điện thoại hoặc email…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-full min-w-0 bg-transparent py-2 text-xs outline-none"
                />
              </label>
              <button type="submit" className={buttonClass}>
                Tìm kiếm
              </button>
            </form>
          </div>
          {!currentData && !error ? (
            <div
              role="status"
              aria-label="Đang tải hồ sơ"
              className="space-y-3 p-4"
            >
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : error ? (
            <p
              role="alert"
              className="m-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300"
            >
              {error}
            </p>
          ) : workers.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-950/30 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Đối tác thợ</th>
                    <th className="px-3 py-3 font-medium">Trạng thái</th>
                    {!workerId && (
                      <th className="px-3 py-3 font-medium">
                        Cập nhật gần nhất
                      </th>
                    )}
                    <th className="px-3 py-3 font-medium">
                      <span className="sr-only">Xem hồ sơ</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {workers.map((worker) => (
                    <tr
                      key={worker.id}
                      className={
                        workerId === worker.id
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/20'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                      }
                    >
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          aria-label={`Mở hồ sơ ${worker.fullName}`}
                          onClick={() => selectWorker(worker.id)}
                          className="flex items-center gap-2.5 text-left"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold text-slate-500">
                            {worker.fullName.charAt(0)}
                          </span>
                          <span>
                            <span className="block min-w-24 text-xs font-semibold">
                              {worker.fullName}
                            </span>
                            <span className="mt-1 block text-[11px] text-slate-500">
                              {worker.user.phone ||
                                worker.user.email ||
                                'Chưa có liên hệ'}
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className="px-3 py-4">
                        <FaceStatusBadge status={worker.status} />
                        <p className="mt-1.5 text-[10px] text-slate-500">
                          {worker.status === 'PENDING'
                            ? `Hạn: ${faceDate(worker.expiresAt)}`
                            : worker.templateVersion
                              ? `Mẫu v${worker.templateVersion}`
                              : 'Chưa có mẫu'}
                        </p>
                      </td>
                      {!workerId && (
                        <td className="whitespace-nowrap px-3 py-4 text-slate-500">
                          {faceDate(worker.updatedAt)}
                        </td>
                      )}
                      <td className="px-3 py-4">
                        <button
                          type="button"
                          aria-label={`Xem hồ sơ ${worker.fullName}`}
                          onClick={() => selectWorker(worker.id)}
                          className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-100 dark:text-indigo-300 dark:hover:bg-indigo-950"
                        >
                          <ArrowUpRight size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <CheckCircle2
                size={32}
                className="mx-auto text-slate-300 dark:text-slate-600"
              />
              <h3 className="mt-3 text-sm font-semibold">
                {filter === 'PENDING'
                  ? 'Đã xử lý hết hàng chờ'
                  : 'Không có hồ sơ phù hợp'}
              </h3>
              <p className="mt-2 text-xs text-slate-500">
                {filter === 'PENDING'
                  ? 'Mở mục Đã xác thực để xem kết quả và người duyệt.'
                  : 'Thử trạng thái khác hoặc thay đổi từ khóa tìm kiếm.'}
              </p>
              <button
                type="button"
                className="mt-4 text-xs font-semibold text-indigo-600 dark:text-indigo-300"
                onClick={() =>
                  selectFilter(filter === 'PENDING' ? 'VERIFIED' : 'ALL')
                }
              >
                {filter === 'PENDING'
                  ? 'Xem hồ sơ đã xác thực'
                  : 'Xem tất cả hồ sơ'}
              </button>
            </div>
          )}
          {pagination && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 px-4 py-3 text-[11px] text-slate-500">
              <span>
                {pagination.total} kết quả · Trang {pagination.page}/
                {pagination.totalPages}
                {loading ? ' · Đang cập nhật…' : ''}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={buttonClass}
                  disabled={loading || pagination.page <= 1}
                  onClick={() => setPage(pagination.page - 1)}
                >
                  Trước
                </button>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={loading || pagination.page >= pagination.totalPages}
                  onClick={() => setPage(pagination.page + 1)}
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </section>
        {workerId && (
          <div className="min-w-0 space-y-3">
            {liveNotice && (
              <p
                role="status"
                className="rounded-xl bg-indigo-50 dark:bg-indigo-950/30 p-3 text-sm text-indigo-700 dark:text-indigo-200"
              >
                {liveNotice}
              </p>
            )}
            <FaceReviewDetail
              key={workerId}
              workerId={workerId}
              externalRevision={reviewRevision}
              syncRevision={syncRevision}
              onClose={() => selectWorker('')}
              onQueue={queue}
              onReviewed={() => {
                setRevision((value) => value + 1);
                setReviewRevision((value) => value + 1);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

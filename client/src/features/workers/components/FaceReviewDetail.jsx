import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileCheck2, X, UserRound } from 'lucide-react';
import Skeleton from '../../../components/ui/Skeleton';
import { faceReviewService } from '../services/faceReviewService';
import FaceStatusBadge, { FACE_STATUSES, faceDate } from './FaceStatusBadge';
import FaceReviewPanel from './FaceReviewPanel';
import FaceReviewHistory from './FaceReviewHistory';
const descriptions = {
  VERIFIED:
    'Kết quả xác thực được giữ lại để quản lý. Thợ xác thực riêng cho từng đơn khi đã đến nơi.',
  REJECTED:
    'Mẫu và ảnh đối chiếu đã xóa. Thợ có thể đăng ký hồ sơ mới sau khi khắc phục lý do từ chối.',
  WITHDRAWN:
    'Mẫu cũ đã bị vô hiệu hóa. Thợ cần đồng ý và đăng ký lại trước khi dùng FaceID theo đơn.',
  NEEDS_ACTION:
    'Hồ sơ thiếu ảnh đối chiếu hoặc đã hết hạn. Hướng dẫn thợ thu hồi mẫu và đăng ký lại.',
  NOT_ENROLLED:
    'Thợ chưa gửi mẫu đăng ký khuôn mặt. Hướng dẫn thợ đăng ký FaceID từ ứng dụng đối tác.',
};
export default function FaceReviewDetail({
  workerId,
  externalRevision,
  syncRevision,
  onReviewed,
  onClose,
  onQueue,
}) {
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    faceReviewService
      .detail(workerId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Không tải được hồ sơ và lịch sử xử lý.');
      });
    return () => controller.abort();
  }, [workerId, externalRevision, syncRevision, revision]);
  if (error)
    return (
      <section className="rounded-xl border border-rose-200 dark:border-rose-900 p-5">
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">
          {error}
        </p>
        <button
          type="button"
          className="mt-3 text-sm underline"
          onClick={() => setRevision((value) => value + 1)}
        >
          Thử lại
        </button>
      </section>
    );
  if (!data || data.worker.id !== workerId)
    return (
      <div aria-label="Đang tải hồ sơ" role="status" className="space-y-4">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  const { worker, history = [], versions = [] } = data;
  const active = ['PENDING', 'NEEDS_ACTION'].includes(worker.status);
  const handled = history.find(
    (item) =>
      item.action ===
      {
        VERIFIED: 'INITIAL_IDENTITY_APPROVED',
        REJECTED: 'INITIAL_IDENTITY_REJECTED',
        WITHDRAWN: 'WITHDRAW_AND_DELETE',
      }[worker.status],
  );
  const actorLabel =
    {
      VERIFIED: 'Người duyệt',
      REJECTED: 'Người từ chối',
      WITHDRAWN: 'Người thu hồi',
    }[worker.status] || 'Người xử lý';
  return (
    <aside aria-label="Chi tiết hồ sơ FaceID" className="min-w-0 space-y-4">
      <header className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-lg font-semibold text-slate-500">
            {worker.fullName.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold">{worker.fullName}</h2>
              <FaceStatusBadge status={worker.status} />
            </div>
            <p className="mt-1 break-all text-xs text-slate-500">
              {worker.user.phone ||
                worker.user.email ||
                'Chưa có thông tin liên hệ'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng chi tiết hồ sơ"
            className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={onClose}
          >
            <X size={17} />
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
          <span>
            {worker.templateVersion
              ? `Mẫu v${worker.templateVersion}`
              : 'Chưa có mẫu'}
          </span>
          <span>Đăng ký: {faceDate(worker.submittedAt)}</span>
          <Link
            to="/admin/workers"
            className="ml-auto inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300"
          >
            <UserRound size={13} />
            Quản lý thợ
          </Link>
        </div>
      </header>
      {!worker.accountEligible && (
        <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
          Tài khoản đang bị hạn chế hoặc hồ sơ nghề nghiệp chưa được duyệt. Kiểm
          tra hồ sơ thợ trước khi xét duyệt FaceID.
        </p>
      )}
      {active ? (
        <FaceReviewPanel
          key={workerId}
          workerId={workerId}
          externalRevision={externalRevision}
          syncRevision={syncRevision}
          onReviewed={() => {
            setRevision((value) => value + 1);
            onReviewed();
          }}
        />
      ) : (
        <section
          className={`rounded-2xl border p-5 ${worker.status === 'VERIFIED' ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40'}`}
        >
          <div className="flex items-center gap-2">
            {worker.status === 'VERIFIED' ? (
              <CheckCircle2 size={22} className="text-emerald-500" />
            ) : (
              <FileCheck2 size={22} className="text-slate-400" />
            )}
            <h3 className="font-semibold">
              {FACE_STATUSES[worker.status]?.title}
            </h3>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {descriptions[worker.status]}
          </p>
          {(worker.reviewedAt || handled) && (
            <dl className="mt-4 grid gap-4 border-t border-slate-200 dark:border-slate-800 pt-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">{actorLabel}</dt>
                <dd className="mt-1 break-all text-sm font-medium">
                  {worker.status === 'VERIFIED'
                    ? worker.reviewedBy?.name ||
                      handled?.actor ||
                      'Chưa ghi nhận'
                    : handled?.actor || 'Chưa ghi nhận'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Thời gian xử lý</dt>
                <dd className="mt-1 text-sm font-medium">
                  {faceDate(
                    worker.status === 'VERIFIED'
                      ? worker.reviewedAt
                      : handled?.at,
                  )}
                </dd>
              </div>
            </dl>
          )}
          {['VERIFIED', 'REJECTED'].includes(worker.status) &&
            (worker.reason || worker.status === 'REJECTED') && (
              <div className="mt-4 rounded-xl bg-white/70 dark:bg-slate-950/50 p-3">
                <p className="text-xs text-slate-500">
                  {worker.status === 'REJECTED'
                    ? 'Lý do từ chối'
                    : 'Ghi chú xét duyệt'}
                </p>
                <p className="mt-1 text-sm">
                  {worker.reason || 'Phiên bản trước chưa lưu lý do chi tiết.'}
                </p>
              </div>
            )}
          <p className="mt-4 text-xs text-slate-500">
            Ảnh đối chiếu chỉ giữ trong thời gian xét duyệt. Kết quả và lịch sử
            xử lý tiếp tục được lưu để tra cứu.
          </p>
          <button
            type="button"
            onClick={onQueue}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Về hàng chờ duyệt
          </button>
        </section>
      )}
      <FaceReviewHistory history={history} versions={versions} />
    </aside>
  );
}

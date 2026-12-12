import React from 'react';
import { Clock3 } from 'lucide-react';
import { faceDate } from './FaceStatusBadge';
const actions = {
  ENROLLED: 'Gửi mẫu đăng ký',
  INITIAL_IDENTITY_APPROVED: 'Duyệt xác thực danh tính',
  INITIAL_IDENTITY_REJECTED: 'Từ chối hồ sơ',
  WITHDRAW_AND_DELETE: 'Thu hồi đồng ý và xóa mẫu',
};
export default function FaceReviewHistory({ history, versions }) {
  return (
    <section
      aria-label="Lịch sử xử lý"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5"
    >
      <h3 className="flex items-center gap-2 font-semibold">
        <Clock3 size={17} className="text-slate-400" />
        Lịch sử xử lý{' '}
        <span className="text-xs font-normal text-slate-400">
          {history.length} hoạt động gần nhất
        </span>
      </h3>
      {history.length ? (
        <ol className="mt-5 space-y-5">
          {history.map((item) => (
            <li
              key={item.id}
              className="relative border-l border-slate-200 dark:border-slate-700 pl-5"
            >
              <span
                className={`absolute -left-1 top-1 h-2 w-2 rounded-full ${item.action === 'INITIAL_IDENTITY_APPROVED' ? 'bg-emerald-500' : item.action === 'INITIAL_IDENTITY_REJECTED' ? 'bg-rose-500' : 'bg-slate-400'}`}
              />
              <div className="flex flex-wrap justify-between gap-1">
                <p className="text-sm font-semibold">
                  {actions[item.action] || 'Cập nhật hồ sơ'}
                </p>
                <time className="text-xs text-slate-500">
                  {faceDate(item.at)}
                </time>
              </div>
              <p className="mt-1 break-all text-xs text-slate-500">
                {item.actor}
              </p>
              {item.reason && (
                <p className="mt-2 rounded-lg bg-slate-50 dark:bg-slate-950 p-3 text-sm">
                  {item.reason}
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="py-6 text-sm text-slate-500">
          Chưa có hoạt động đăng ký hoặc xét duyệt FaceID.
        </p>
      )}
      {!!versions?.length && (
        <details className="mt-5 border-t border-slate-200 dark:border-slate-800 pt-4 text-sm">
          <summary className="cursor-pointer text-slate-500">
            Các phiên bản mẫu ({versions.length} gần nhất)
          </summary>
          <ul className="mt-3 space-y-2">
            {versions.map((item) => (
              <li
                key={item.version}
                className="flex flex-wrap justify-between gap-2 text-xs"
              >
                <span>
                  Mẫu v{item.version} ·{' '}
                  {item.deletedAt
                    ? 'Đã xóa'
                    : item.reviewedAt
                      ? 'Đã duyệt'
                      : 'Chưa duyệt'}
                </span>
                <span className="text-slate-500">
                  {faceDate(item.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

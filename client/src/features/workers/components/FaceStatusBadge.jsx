import React from 'react';
export const FACE_STATUSES = {
  ALL: {
    label: 'Tất cả',
    color: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800',
  },
  PENDING: {
    label: 'Chờ duyệt',
    color: 'text-amber-700 dark:text-amber-300 bg-amber-500/10',
    title: 'Đang chờ đối chiếu danh tính',
  },
  VERIFIED: {
    label: 'Đã xác thực',
    color: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10',
    title: 'Danh tính đã được xác thực',
  },
  REJECTED: {
    label: 'Từ chối',
    color: 'text-rose-700 dark:text-rose-300 bg-rose-500/10',
    title: 'Hồ sơ đã bị từ chối',
  },
  WITHDRAWN: {
    label: 'Đã thu hồi',
    color: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800',
    title: 'Thợ đã thu hồi mẫu khuôn mặt',
  },
  NEEDS_ACTION: {
    label: 'Cần đăng ký lại',
    color: 'text-orange-700 dark:text-orange-300 bg-orange-500/10',
    title: 'Hồ sơ cần đăng ký lại',
  },
  NOT_ENROLLED: {
    label: 'Chưa đăng ký',
    color: 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800',
    title: 'Thợ chưa đăng ký FaceID',
  },
};
export const faceDate = (value) =>
  value
    ? new Date(value).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : 'Chưa ghi nhận';
export default function FaceStatusBadge({ status }) {
  const item = FACE_STATUSES[status] || FACE_STATUSES.NOT_ENROLLED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${item.color}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {item.label}
    </span>
  );
}

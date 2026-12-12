import React from 'react';
import Skeleton from '../../../components/ui/Skeleton';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { FEEDBACK_CATEGORY_LABELS, FEEDBACK_STATUS_META } from '../constants/feedbackConstants';

const COLUMNS = ['Mã góp ý', 'Khách hàng', 'Phân loại', 'Tiêu đề', 'Trạng thái', 'Ngày gửi'];
const td = 'px-3 py-2.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap';

export default function FeedbackTable({ rows, loading, selectedId, onSelect }) {
  return (
    <div className="flex-1 min-h-0 overflow-auto rounded-control border border-border dark:border-border bg-surface dark:bg-surface">
      <table className="w-full text-left" id="admin-feedback-table">
        <thead className="sticky top-0 bg-canvas dark:bg-[#111827] z-10">
          <tr>
            {COLUMNS.map((col) => (
              <th key={col} className="px-3 py-2 text-caption font-semibold uppercase tracking-wide text-text-secondary">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {loading && !rows.length ? (
            [0, 1, 2, 3].map((i) => (
              <tr key={i}><td colSpan={COLUMNS.length} className="px-3 py-3"><Skeleton className="h-5 w-full" /></td></tr>
            ))
          ) : (
            rows.map((item) => {
              const status = FEEDBACK_STATUS_META[item.status] || FEEDBACK_STATUS_META.NEW;
              return (
                <tr
                  key={item.id}
                  id={`feedback-row-${item.id}`}
                  onClick={() => onSelect(item.id)}
                  className={`cursor-pointer transition-colors ${
                    selectedId === item.id
                      ? 'bg-blue-50/80 dark:bg-blue-500/10'
                      : "hover:bg-canvas dark:hover:bg-surface"
                  }`}
                >
                  <td className={`${td} font-mono font-semibold`}>{item.feedbackCode}</td>
                  <td className={td}>
                    <div className="font-medium text-text dark:text-white">
                      {item.sender?.fullName || 'Khách hàng FixGo'}
                    </div>
                    <div className="text-caption text-text-secondary">{item.sender?.phone || item.sender?.email || '—'}</div>
                  </td>
                  <td className={td}>{FEEDBACK_CATEGORY_LABELS[item.category] || item.category}</td>
                  <td className={`${td} max-w-[260px] truncate`} title={item.title}>{item.title}</td>
                  <td className={td}>
                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold ${status.cls}`}>
                      {status.label}
                    </span>
                  </td>
                  <td className={td}>{formatVietnameseDateTime(item.createdAt)}</td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

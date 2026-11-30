import React from 'react';
import Skeleton from '../../../components/ui/Skeleton';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { FEEDBACK_CATEGORY_LABELS, FEEDBACK_STATUS_META } from '../constants/feedbackConstants';

const COLUMNS = ['Mã góp ý', 'Khách hàng', 'Phân loại', 'Tiêu đề', 'Trạng thái', 'Ngày gửi'];
const td = 'px-3 py-2.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap';

export default function FeedbackTable({ rows, loading, selectedId, onSelect }) {
  return (
    <div className="flex-1 min-h-0 overflow-auto rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0f172a]">
      <table className="w-full text-left" id="admin-feedback-table">
        <thead className="sticky top-0 bg-slate-50 dark:bg-[#111827] z-10">
          <tr>
            {COLUMNS.map((col) => (
              <th key={col} className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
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
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <td className={`${td} font-mono font-semibold`}>{item.feedbackCode}</td>
                  <td className={td}>
                    <div className="font-medium text-slate-900 dark:text-white">
                      {item.sender?.fullName || 'Khách hàng FixGo'}
                    </div>
                    <div className="text-[11px] text-slate-500">{item.sender?.phone || item.sender?.email || '—'}</div>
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

import React from 'react';
import Skeleton from '../../../components/ui/Skeleton';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { REQUESTER_ROLE, SUPPORT_CATEGORY } from '../constants/supportConstants';
import SupportStatusBadge from './SupportStatusBadge';

const COLUMNS = ['Mã yêu cầu', 'Người gửi', 'Loại vấn đề', 'Tiêu đề', 'Đơn liên quan', 'Trạng thái', 'Phụ trách', 'Ngày tạo', 'Cập nhật'];
const td = 'px-3 py-2.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap';

export default function SupportTicketTable({ rows, loading, selectedId, onSelect }) {
  return (
    <div className="flex-1 min-h-0 overflow-auto rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0f172a]">
      <table className="w-full text-left" id="support-ticket-table">
        <thead className="sticky top-0 bg-slate-50 dark:bg-[#111827] z-10">
          <tr>{COLUMNS.map((c) => <th key={c} className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{c}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {loading && !rows.length
            ? [0, 1, 2, 3].map((i) => (
                <tr key={i}><td colSpan={COLUMNS.length} className="px-3 py-3"><Skeleton className="h-5 w-full" /></td></tr>
              ))
            : rows.map((t) => (
                <tr key={t.id} id={`support-row-${t.id}`} onClick={() => onSelect(t.id)} aria-selected={selectedId === t.id}
                  className={`cursor-pointer transition-colors ${selectedId === t.id ? 'bg-blue-50/80 dark:bg-blue-500/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}`}>
                  <td className={`${td} font-mono font-semibold`}>{t.ticketCode}</td>
                  <td className={td}>
                    <div className="font-medium text-slate-900 dark:text-white">{t.requester?.name || 'Chưa đặt tên'}</div>
                    <div className="text-[11px] text-slate-500">{REQUESTER_ROLE[t.requesterRole] || t.requesterRole}</div>
                  </td>
                  <td className={td}>{SUPPORT_CATEGORY[t.category] || t.category}</td>
                  <td className={`${td} max-w-[260px] truncate`} title={t.subject}>{t.subject}</td>
                  <td className={`${td} font-mono`}>{t.order?.code || '—'}</td>
                  <td className={td}><SupportStatusBadge status={t.status} /></td>
                  <td className={td}>{t.assignedAdmin?.name || <span className="text-slate-400">Chưa phân công</span>}</td>
                  <td className={td}>{formatVietnameseDateTime(t.createdAt)}</td>
                  <td className={td}>{formatVietnameseDateTime(t.lastActivityAt)}</td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}

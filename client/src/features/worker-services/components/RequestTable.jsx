import React from 'react';
import Skeleton from '../../../components/ui/Skeleton';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import ApprovalBadge from './ApprovalBadge';

const td = 'px-3 py-2.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap';
const btn = 'px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer disabled:opacity-50';

export default function RequestTable({ rows, loading, checked, onCheck, busyId, onApprove, onReject, onOpenWorker, selectedWorkerId }) {
  const pending = rows.filter((r) => r.approvalStatus === 'PENDING');
  const allChecked = pending.length > 0 && pending.every((r) => checked.includes(r.id));
  return (
    <div className="flex-1 min-h-0 overflow-auto rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0f172a]">
      <table className="w-full text-left" id="svc-request-table">
        <thead className="sticky top-0 bg-slate-50 dark:bg-[#111827]">
          <tr>
            <th className="px-3 py-2"><input type="checkbox" aria-label="Chọn tất cả yêu cầu chờ duyệt" checked={allChecked} disabled={!pending.length}
              onChange={() => onCheck(allChecked ? [] : pending.map((r) => r.id))} /></th>
            {['Người thợ', 'Dịch vụ', 'Danh mục · Đối tượng', 'Ngày đăng ký', 'Trạng thái', 'Hành động'].map((c) => (
              <th key={c} className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {loading && !rows.length ? [0, 1, 2].map((i) => <tr key={i}><td colSpan={7} className="px-3 py-3"><Skeleton className="h-5 w-full" /></td></tr>)
            : rows.map((r) => (
              <tr key={r.id} id={`svc-row-${r.id}`} className={selectedWorkerId === r.worker.id ? 'bg-blue-50/70 dark:bg-blue-500/10' : ''}>
                <td className="px-3"><input type="checkbox" aria-label={`Chọn ${r.serviceName}`} disabled={r.approvalStatus !== 'PENDING'}
                  checked={checked.includes(r.id)} onChange={() => onCheck(checked.includes(r.id) ? checked.filter((x) => x !== r.id) : [...checked, r.id])} /></td>
                <td className={td}>
                  <button type="button" onClick={() => onOpenWorker(r.worker.id)} className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">{r.worker.fullName || 'Chưa đặt tên'}</button>
                  <div className="text-[11px] text-slate-500">{r.worker.phone || ''}</div>
                </td>
                <td className={`${td} font-medium text-slate-900 dark:text-white`}>{r.serviceName}{!r.offered && <span className="ml-1 text-rose-500">(ngừng cung cấp)</span>}</td>
                <td className={td}>{[r.category?.name, r.target?.name].filter(Boolean).join(' · ')}</td>
                <td className={td}>{formatVietnameseDateTime(r.requestedAt)}</td>
                <td className={td}><ApprovalBadge status={r.approvalStatus} />{r.rejectionReason && <div className="text-[11px] text-slate-500 max-w-[200px] truncate" title={r.rejectionReason}>{r.rejectionReason}</div>}</td>
                <td className={td}>
                  {r.approvalStatus === 'PENDING' ? (
                    <div className="flex gap-1.5">
                      <button type="button" className={`${btn} bg-emerald-600 text-white`} disabled={Boolean(busyId) || !r.offered} onClick={() => onApprove(r)}>Duyệt</button>
                      <button type="button" className={`${btn} bg-rose-600 text-white`} disabled={Boolean(busyId)} onClick={() => onReject(r)}>Từ chối</button>
                    </div>
                  ) : <span className="text-slate-400">—</span>}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

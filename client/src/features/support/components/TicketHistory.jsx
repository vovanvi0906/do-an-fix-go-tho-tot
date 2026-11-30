import React from 'react';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { HISTORY_ACTION, SUPPORT_STATUS } from '../constants/supportConstants';

// Audit trail written by the backend (who, when, from → to, note).
export default function TicketHistory({ histories = [] }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Lịch sử cập nhật</h3>
      <ol className="space-y-1.5 border-l border-slate-200 dark:border-slate-700 pl-3">
        {histories.map((h) => (
          <li key={h.id} className="text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold">{HISTORY_ACTION[h.action] || h.action}</span>
            {h.toStatus && <> → {SUPPORT_STATUS[h.toStatus]?.label || h.toStatus}</>}
            {' · '}{h.actor?.name || 'Hệ thống'} · <span className="text-slate-400">{formatVietnameseDateTime(h.createdAt)}</span>
            {h.note && <div className="text-slate-500 italic">“{h.note}”</div>}
          </li>
        ))}
      </ol>
    </section>
  );
}

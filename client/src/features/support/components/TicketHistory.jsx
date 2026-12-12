import React from 'react';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { HISTORY_ACTION, SUPPORT_STATUS } from '../constants/supportConstants';

// Audit trail written by the backend (who, when, from → to, note).
export default function TicketHistory({ histories = [] }) {
  return (
    <section className="space-y-2">
      <h3 className="text-caption font-bold uppercase tracking-wide text-text-secondary">Lịch sử cập nhật</h3>
      <ol className="space-y-1.5 border-l border-border dark:border-border pl-3">
        {histories.map((h) => (
          <li key={h.id} className="text-caption text-text-secondary dark:text-text">
            <span className="font-semibold">{HISTORY_ACTION[h.action] || h.action}</span>
            {h.toStatus && <> → {SUPPORT_STATUS[h.toStatus]?.label || h.toStatus}</>}
            {' · '}{h.actor?.name || 'Hệ thống'} · <span className="text-text-muted">{formatVietnameseDateTime(h.createdAt)}</span>
            {h.note && <div className="text-text-secondary italic">“{h.note}”</div>}
          </li>
        ))}
      </ol>
    </section>
  );
}

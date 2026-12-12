import React, { useEffect, useState } from 'react';
import { NEXT_ACTIONS, NOTE_MAX } from '../constants/supportConstants';

const btn = (primary) => `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
  primary ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'}`;

// Only FSM-valid transitions are offered; the backend re-validates every one.
export default function TicketActions({ ticket, assignees, busy, onStatus, onAssign }) {
  const [pending, setPending] = useState(null);
  const [note, setNote] = useState('');
  useEffect(() => { setPending(null); setNote(''); }, [ticket.id, ticket.status]);
  const actions = NEXT_ACTIONS[ticket.status] || [];
  const trigger = (a) => (a.note ? setPending(a) : onStatus(a.to));
  const confirm = async () => { if (await onStatus(pending.to, note.trim())) setPending(null); };
  return (
    <section className="space-y-2.5">
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <button key={a.to} type="button" id={`support-action-${a.to.toLowerCase()}`} className={btn(a.primary)} disabled={Boolean(busy)} onClick={() => trigger(a)}>
            {a.label}
          </button>
        ))}
        {!actions.length && <span className="text-caption text-text-secondary">Yêu cầu đã đóng, không còn thao tác trạng thái.</span>}
      </div>
      {pending && (
        <div className="space-y-2">
          <label htmlFor="support-action-note" className="text-caption font-semibold text-text-secondary dark:text-text">{pending.note} *</label>
          <textarea id="support-action-note" value={note} maxLength={NOTE_MAX} onChange={(e) => setNote(e.target.value)} rows={3}
            className="w-full p-2 text-caption rounded-lg border border-border dark:border-border bg-surface dark:bg-surface text-text dark:text-text" />
          <div className="flex gap-2">
            <button type="button" className={btn(true)} disabled={!note.trim() || Boolean(busy)} onClick={confirm}>Xác nhận</button>
            <button type="button" className={btn(false)} onClick={() => setPending(null)}>Hủy</button>
          </div>
        </div>
      )}
      {ticket.status !== 'CLOSED' && (
        <label className="flex items-center gap-2 text-caption text-text-secondary dark:text-text">
          Người phụ trách
          <select aria-label="Phân công" value={ticket.assignedAdmin?.id || ''} disabled={Boolean(busy)} onChange={(e) => onAssign(e.target.value)}
            className="px-2 py-1 rounded-lg border border-border dark:border-border bg-surface dark:bg-surface">
            <option value="">Chưa phân công</option>
            {assignees.map((a) => <option key={a.id} value={a.id}>{a.name || a.email || a.id.slice(0, 8)}</option>)}
          </select>
        </label>
      )}
      <p className="text-caption text-text-muted">Thao tác hỗ trợ không thay đổi trạng thái đơn hàng, thanh toán hay FaceID.</p>
    </section>
  );
}

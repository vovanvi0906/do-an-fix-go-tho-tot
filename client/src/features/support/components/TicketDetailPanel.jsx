import React from 'react';
import { X, AlertCircle } from 'lucide-react';
import Skeleton from '../../../components/ui/Skeleton';
import { useSupportTicketDetail } from '../hooks/useSupportTicketDetail';
import SupportStatusBadge from './SupportStatusBadge';
import TicketInfoSection from './TicketInfoSection';
import TicketActions from './TicketActions';
import TicketConversation from './TicketConversation';
import TicketHistory from './TicketHistory';

export default function TicketDetailPanel({ ticketId, assignees, onClose, onChanged }) {
  const d = useSupportTicketDetail(ticketId, onChanged);
  const t = d.ticket;
  return (
    <aside id="support-detail-panel" aria-label="Chi tiết yêu cầu hỗ trợ"
      className="w-full lg:w-[440px] shrink-0 h-full overflow-auto rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0f172a] p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">{t?.ticketCode || '…'}</span>
          {t && <SupportStatusBadge status={t.status} />}
        </div>
        <button type="button" onClick={onClose} aria-label="Đóng chi tiết" className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><X className="w-4 h-4" /></button>
      </div>
      {d.actionError && (
        <div role="alert" className="flex gap-2 p-2.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs"><AlertCircle className="w-4 h-4 shrink-0" />{d.actionError}</div>
      )}
      {d.loading ? <div className="space-y-2"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-24 w-full" /></div>
        : !t ? <p className="text-xs text-rose-500">{d.error || 'Không tìm thấy yêu cầu.'}</p> : (
          <>
            <TicketInfoSection ticket={t} />
            <TicketActions ticket={t} assignees={assignees} busy={d.busy} onStatus={d.changeStatus} onAssign={d.assign} />
            <TicketConversation messages={d.messages} canReply={t.status !== 'CLOSED'} busy={d.busy} onReply={d.reply} />
            <TicketHistory histories={t.histories} />
          </>
        )}
    </aside>
  );
}

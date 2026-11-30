import React from 'react';
import { User, Briefcase, Smartphone } from 'lucide-react';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { REQUESTER_ROLE, SUPPORT_CATEGORY } from '../constants/supportConstants';

const Row = ({ icon: Icon, children }) => (
  <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300"><Icon className="w-3.5 h-3.5 mt-0.5 text-slate-400 shrink-0" /><div>{children}</div></div>
);

// Read-only context. Linking to the order does not grant any order/payment/FaceID mutation.
export default function TicketInfoSection({ ticket }) {
  const r = ticket.requester;
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">{ticket.subject}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{SUPPORT_CATEGORY[ticket.category]} · Tạo {formatVietnameseDateTime(ticket.createdAt)}</p>
      </div>
      <Row icon={User}>
        <span className="font-semibold">{r?.name || 'Chưa đặt tên'}</span> · {REQUESTER_ROLE[ticket.requesterRole] || ticket.requesterRole}
        <div className="text-slate-500">{[r?.phone, r?.email].filter(Boolean).join(' · ') || 'Không có thông tin liên hệ'}</div>
      </Row>
      {ticket.order && (
        <Row icon={Briefcase}>
          Đơn <span className="font-mono font-semibold">{ticket.order.code}</span>
          {ticket.order.serviceName ? ` · ${ticket.order.serviceName}` : ''} · Trạng thái đơn: {ticket.order.status}
        </Row>
      )}
      {ticket.technicalContext && (
        <Row icon={Smartphone}>
          {Object.entries(ticket.technicalContext).map(([k, v]) => <span key={k} className="mr-2"><span className="text-slate-400">{k}:</span> {v}</span>)}
        </Row>
      )}
      <p className="text-sm whitespace-pre-wrap text-slate-800 dark:text-slate-100 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">{ticket.description}</p>
      {ticket.attachments?.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {ticket.attachments.map((a) => (a.url ? (
            <a key={a.id} href={a.url} target="_blank" rel="noreferrer noopener" title={a.fileName}>
              <img src={a.url} alt={a.fileName} className="w-20 h-20 object-cover rounded-lg border border-slate-200 dark:border-slate-700" />
            </a>
          ) : <span key={a.id} className="text-xs text-slate-400">{a.fileName} (không tải được)</span>))}
          <p className="w-full text-[11px] text-slate-400">Liên kết ảnh là liên kết ký có thời hạn, chỉ cấp cho tài khoản có quyền.</p>
        </div>
      )}
      {ticket.resolutionNote && (
        <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 text-xs">
          <div className="font-semibold text-emerald-700 dark:text-emerald-300 mb-1">Nội dung giải quyết</div>
          <p className="whitespace-pre-wrap text-slate-700 dark:text-slate-200">{ticket.resolutionNote}</p>
        </div>
      )}
    </section>
  );
}

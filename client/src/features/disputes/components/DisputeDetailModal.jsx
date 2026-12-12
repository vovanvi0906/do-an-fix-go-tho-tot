import React, { useState } from 'react';
import { Send } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { STAGE_LABELS, labelForClassification } from '../constants/disputeConstants';
import DisputeOrderEvidence from './DisputeOrderEvidence';
import DisputeWorkflowActions from './DisputeWorkflowActions';

export default function DisputeDetailModal({
  detail,
  assignees,
  mutating,
  onClose,
  onUpdateWorkflow,
  onSendReply,
}) {
  const [reply, setReply] = useState('');
  const stageMeta = STAGE_LABELS[detail?.stage] || STAGE_LABELS.OPEN;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !detail) return;
    const ok = await onSendReply(detail.id, reply.trim());
    if (ok) setReply('');
  };

  return (
    <Modal
      isOpen={Boolean(detail)}
      onClose={onClose}
      size="xl"
      title={detail ? `Hồ sơ tranh chấp ${detail.ticketCode}` : ''}
      subtitle={detail?.subject || ''}
      footer={<Button variant="secondary" onClick={onClose}>Đóng</Button>}
    >
      {detail && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <div className="space-y-0.5">
              <p className="font-bold text-slate-900 dark:text-white">
                Người gửi: {detail.requester?.name || 'N/A'} ({detail.requester?.phone || detail.requesterRole})
              </p>
              <p className="text-slate-600 dark:text-slate-300">{detail.description}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Badge tone="neutral">{labelForClassification(detail.disputeType)}</Badge>
              <Badge tone={stageMeta.tone} dot>{stageMeta.label}</Badge>
            </div>
          </div>

          <DisputeWorkflowActions
            detail={detail}
            assignees={assignees}
            mutating={mutating}
            onUpdateWorkflow={onUpdateWorkflow}
          />

          <DisputeOrderEvidence detail={detail} />

          {detail.internalNotes?.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/50 space-y-1.5">
              <p className="font-bold text-amber-800 dark:text-amber-300">Ghi chú nội bộ</p>
              {detail.internalNotes.map((n) => (
                <p key={n.id} className="text-[11px] text-slate-700 dark:text-slate-300">
                  <strong>{n.actorName}:</strong> {n.text} <span className="text-slate-400">({formatVietnameseDateTime(n.createdAt)})</span>
                </p>
              ))}
            </div>
          )}

          <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
            <p className="font-bold text-slate-800 dark:text-slate-200">Trao đổi với các bên ({detail.messages?.length || 0})</p>
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {(detail.messages || []).map((m) => (
                <div key={m.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 flex justify-between gap-2">
                  <div>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">{m.sender?.name || m.senderRole}: </span>
                    <span>{m.body}</span>
                  </div>
                  <span className="text-[10.5px] text-slate-400 shrink-0">{formatVietnameseDateTime(m.createdAt)}</span>
                </div>
              ))}
            </div>
            {detail.stage !== 'CLOSED' && (
              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Nhập phản hồi chính thức tới các bên..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] text-xs"
                />
                <Button type="submit" size="sm" loading={mutating} disabled={!reply.trim()}>
                  <Send className="w-3.5 h-3.5" />
                  Gửi
                </Button>
              </form>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

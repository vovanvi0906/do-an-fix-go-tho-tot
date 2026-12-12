import React, { useEffect, useState } from 'react';
import Dropdown from '../../../components/ui/Dropdown';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import { CLASSIFICATION_OPTIONS, PRIORITY_OPTIONS } from '../constants/disputeConstants';

export default function DisputeWorkflowActions({ detail, assignees = [], mutating, onUpdateWorkflow }) {
  const [disputeType, setDisputeType] = useState(detail?.disputeType || 'OTHER');
  const [priority, setPriority] = useState(detail?.priority || 'MEDIUM');
  const [assignedAdminId, setAssignedAdminId] = useState(detail?.assignedAdmin?.id || '');
  const [internalNote, setInternalNote] = useState('');
  const [resolutionNote, setResolutionNote] = useState(detail?.resolutionNote || '');
  const [pendingStage, setPendingStage] = useState(null);

  useEffect(() => {
    setDisputeType(detail?.disputeType || 'OTHER');
    setPriority(detail?.priority || 'MEDIUM');
    setAssignedAdminId(detail?.assignedAdmin?.id || '');
    setResolutionNote(detail?.resolutionNote || '');
  }, [detail]);

  if (!detail) return null;

  const submitPatch = async (extra = {}) => {
    const ok = await onUpdateWorkflow(detail.id, {
      disputeType,
      priority,
      assignedAdminId: assignedAdminId || null,
      internalNote: internalNote.trim() || undefined,
      resolutionNote: resolutionNote.trim() || undefined,
      expectedVersion: detail.version,
      ...extra,
    });
    if (ok && internalNote.trim()) setInternalNote('');
  };

  return (
    <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <Dropdown label="Phân loại" value={disputeType} options={CLASSIFICATION_OPTIONS} onChange={(e) => setDisputeType(e.target.value)} />
        <Dropdown label="Mức ưu tiên" value={priority} options={PRIORITY_OPTIONS} onChange={(e) => setPriority(e.target.value)} />
        <Dropdown
          label="Người phụ trách"
          value={assignedAdminId}
          options={[{ value: '', label: 'Chưa phân công' }, ...assignees.map((a) => ({ value: a.id, label: a.name }))]}
          onChange={(e) => setAssignedAdminId(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <textarea
          rows={2}
          placeholder="Ghi chú nội bộ Admin (không hiển thị cho khách/thợ)..."
          value={internalNote}
          onChange={(e) => setInternalNote(e.target.value)}
          className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] text-xs"
        />
        <textarea
          rows={2}
          placeholder="Kết quả giải quyết (bắt buộc khi Đã giải quyết / Đóng)..."
          value={resolutionNote}
          onChange={(e) => setResolutionNote(e.target.value)}
          className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] text-xs"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-[11px] text-amber-600 dark:text-amber-400">
          Bảo toàn tài chính: không tự hoàn tiền/trừ ví hoặc bỏ qua FSM đơn hàng tại đây.
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="secondary" loading={mutating} onClick={() => submitPatch({})}>
            Lưu phân loại / ghi chú
          </Button>
          {detail.stage === 'OPEN' && (
            <Button size="sm" variant="primary" loading={mutating} onClick={() => submitPatch({ stage: 'IN_REVIEW' })}>
              Tiếp nhận xử lý
            </Button>
          )}
          {['IN_REVIEW', 'OPEN'].includes(detail.stage) && (
            <Button size="sm" variant="outline" loading={mutating} onClick={() => submitPatch({ stage: 'WAITING_RESPONSE' })}>
              Yêu cầu bổ sung
            </Button>
          )}
          {['IN_REVIEW', 'WAITING_RESPONSE', 'OPEN'].includes(detail.stage) && (
            <Button size="sm" variant="success" loading={mutating} onClick={() => setPendingStage('RESOLVED')}>
              Đánh dấu Đã giải quyết
            </Button>
          )}
          {detail.stage !== 'CLOSED' ? (
            <Button size="sm" variant="danger" loading={mutating} onClick={() => setPendingStage('CLOSED')}>
              Đóng khiếu nại
            </Button>
          ) : (
            <Button size="sm" variant="warning" loading={mutating} onClick={() => setPendingStage('OPEN')}>
              Mở lại
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingStage)}
        onClose={() => setPendingStage(null)}
        tone={pendingStage === 'RESOLVED' ? 'success' : 'danger'}
        loading={mutating}
        title="Xác nhận chuyển trạng thái khiếu nại"
        message={`Chuyển hồ sơ ${detail.ticketCode} sang trạng thái ${pendingStage}?`}
        confirmDisabled={['RESOLVED', 'CLOSED'].includes(pendingStage) && !resolutionNote.trim()}
        onConfirm={async () => {
          const stage = pendingStage;
          setPendingStage(null);
          await submitPatch({ stage });
        }}
      >
        {['RESOLVED', 'CLOSED'].includes(pendingStage) && !resolutionNote.trim() && (
          <p className="text-[11px] text-rose-500 font-semibold">Vui lòng nhập "Kết quả giải quyết" trước khi xác nhận.</p>
        )}
      </ConfirmDialog>
    </div>
  );
}

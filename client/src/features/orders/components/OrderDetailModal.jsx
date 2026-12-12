import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Dropdown from '../../../components/ui/Dropdown';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { ORDER_STATUS_META, getAllowedNextStatuses } from '../constants/orderFsm';
import OrderFinanceEvidenceCard from './OrderFinanceEvidenceCard';

export default function OrderDetailModal({
  isOpen,
  onClose,
  order,
  onUpdateStatus,
  onCancelOrder,
  mutating,
}) {
  const allowedNext = getAllowedNextStatuses(order?.status);
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    setNextStatus(allowedNext[0] || '');
    setNote('');
  }, [order?.id, order?.status]);

  if (!isOpen || !order) return null;
  const meta = ORDER_STATUS_META[order.status] || { label: order.status, tone: 'neutral' };
  const canCancel = allowedNext.includes('CANCELLED');

  const submitTransition = async (e) => {
    e.preventDefault();
    if (!nextStatus) return;
    await onUpdateStatus(order.id, nextStatus, note);
    setNote('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={`Đơn hàng #${order.id.slice(0, 8).toUpperCase()}`}
      subtitle={`${order.service?.name || 'Dịch vụ'} • Khởi tạo ${formatVietnameseDateTime(order.createdAt)}`}
      footer={
        <>
          {canCancel && (
            <Button variant="danger" onClick={() => onCancelOrder(order)} disabled={mutating}>
              Hủy đơn này
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>Đóng</Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
          <div className="space-y-0.5">
            <p className="font-semibold text-slate-900 dark:text-white">Khách: {order.customer?.name || 'N/A'} ({order.customer?.phone || 'N/A'})</p>
            <p className="text-slate-500">Thợ: {order.worker?.fullName || 'Chưa gán'} {order.worker?.user?.phone ? `(${order.worker.user.phone})` : ''}</p>
            <p className="text-slate-500">Địa chỉ: {order.addressText || order.address?.street || order.pickupAddress || 'N/A'}</p>
          </div>
          <Badge tone={meta.tone} dot>{meta.label}</Badge>
        </div>

        <OrderFinanceEvidenceCard order={order} />

        <form onSubmit={submitTransition} className="p-3 rounded-xl border border-blue-200/80 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-950/20 space-y-2.5">
          <div className="flex items-center justify-between gap-2 font-bold text-blue-800 dark:text-blue-300">
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Chuyển trạng thái theo FSM Backend</span>
            <span className="text-[11px] font-normal">Không thể nhảy cóc sang COMPLETED khi chưa hợp lệ</span>
          </div>
          {allowedNext.length ? (
            <div className="flex flex-wrap gap-2">
              <Dropdown
                aria-label="Trạng thái hợp lệ tiếp theo"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                options={allowedNext.map((s) => ({ value: s, label: `${s} (${ORDER_STATUS_META[s]?.label || s})` }))}
              />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú can thiệp Admin..."
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] text-xs"
              />
              <Button type="submit" size="sm" loading={mutating} disabled={!nextStatus}>Xác nhận chuyển</Button>
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">Đơn ở trạng thái kết thúc ({order.status}) — không có bước chuyển tiếp.</p>
          )}
        </form>
      </div>
    </Modal>
  );
}

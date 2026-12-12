import React from 'react';
import { Link } from 'react-router-dom';
import Modal from '../../../components/ui/Modal';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

export default function CommissionDetailModal({ row, onClose }) {
  return (
    <Modal
      isOpen={Boolean(row)}
      onClose={onClose}
      title={row ? `Chi tiết hoa hồng đơn #${row.orderId.slice(0, 8)}` : ''}
      subtitle="Bản ghi CommissionRecord gắn với Payment"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Đóng</Button>
          {row && (
            <Link
              to={`/admin/orders?search=${row.orderId}`}
              className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
            >
              Mở đơn hàng
            </Link>
          )}
        </>
      }
    >
      {row && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <div><span className="text-slate-400">Mã đơn đầy đủ</span><p className="font-mono font-semibold text-slate-900 dark:text-white break-all">{row.orderId}</p></div>
            <div><span className="text-slate-400">Thợ</span><p className="font-semibold text-slate-900 dark:text-white">{row.worker?.fullName || 'N/A'}</p></div>
            <div><span className="text-slate-400">Danh mục</span><p className="text-slate-800 dark:text-slate-200">{row.category?.name || 'Khác'}</p></div>
            <div><span className="text-slate-400">Dịch vụ</span><p className="text-slate-800 dark:text-slate-200">{row.service?.name || 'Dịch vụ'}</p></div>
          </div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex justify-between"><span>Tổng thanh toán (GMV)</span><strong className="font-mono">{formatCurrency(row.grossAmount)}</strong></div>
            <div className="flex justify-between"><span>Tỷ lệ hoa hồng (snapshot)</span><strong>{row.commissionPercent}%</strong></div>
            <div className="flex justify-between text-blue-600 dark:text-blue-400"><span>Hoa hồng FixGo</span><strong className="font-mono">{formatCurrency(row.commissionAmount)}</strong></div>
            <div className="flex justify-between text-emerald-600 dark:text-emerald-400"><span>Thu nhập ròng thợ</span><strong className="font-mono">{formatCurrency(row.workerEarnings)}</strong></div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Phương thức: <Badge tone="neutral">{row.paymentMethod}</Badge> <Badge tone="success">{row.paymentStatus}</Badge></span>
            <span>Ghi nhận: {formatVietnameseDateTime(row.paidAt || row.createdAt)}</span>
          </div>
        </div>
      )}
    </Modal>
  );
}

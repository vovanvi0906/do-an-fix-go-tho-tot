import React from 'react';
import { Link } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

export default function DisputeOrderEvidence({ detail }) {
  const order = detail?.orderDetail;
  const images = order?.images || [];
  const attachments = detail?.attachments || [];
  const histories = detail?.histories || [];

  return (
    <div className="space-y-3 text-xs">
      {order ? (
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/70 dark:bg-slate-900/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900 dark:text-white">
              Đơn hàng #{order.id.slice(0, 8)} • {order.service?.name || 'Dịch vụ'}
            </span>
            <div className="flex items-center gap-1.5">
              <Badge tone="info">{order.status}</Badge>
              <Link to={`/admin/orders?search=${order.id}`} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                Xem đơn đầy đủ
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div><span className="text-slate-400">Giá dự kiến</span><p className="font-mono font-semibold">{formatCurrency(order.estimatedPrice)}</p></div>
            <div><span className="text-slate-400">Giá cuối cùng</span><p className="font-mono font-semibold">{formatCurrency(order.finalPrice ?? order.totalPrice ?? order.estimatedPrice)}</p></div>
            <div><span className="text-slate-400">Thanh toán</span><p className="font-semibold">{order.payment ? `${order.payment.method} (${order.payment.status})` : 'Chưa thanh toán'}</p></div>
            <div><span className="text-slate-400">Hoa hồng</span><p className="font-mono font-semibold">{order.commissionRecord ? formatCurrency(order.commissionRecord.commissionAmount) : 'Chưa ghi nhận'}</p></div>
          </div>
        </div>
      ) : (
        <p className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-500">
          Hồ sơ này không gắn với đơn hàng cụ thể.
        </p>
      )}

      {(images.length > 0 || attachments.length > 0) && (
        <div className="space-y-1.5">
          <p className="font-bold text-slate-800 dark:text-slate-200">Ảnh &amp; Bằng chứng ({images.length + attachments.length})</p>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {images.map((img) => (
              <a key={img.id} href={img.imageUrl} target="_blank" rel="noreferrer" className="block rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
                <img src={img.imageUrl} alt={img.type} className="w-full h-16 object-cover" />
                <span className="block px-1.5 py-0.5 text-[10px] text-center bg-slate-100 dark:bg-slate-800">{img.type}</span>
              </a>
            ))}
            {attachments.map((att) => (
              <a key={att.id} href={att.url} target="_blank" rel="noreferrer" className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-[10.5px] text-blue-600 truncate">
                {att.fileName || 'Tệp đính kèm'}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <p className="font-bold text-slate-800 dark:text-slate-200">Timeline xử lý ({histories.length})</p>
        <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
          {histories.map((h) => (
            <div key={h.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 flex items-start justify-between gap-2 text-[11px]">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{h.actor?.name || 'Hệ thống'}: </span>
                <span className="text-slate-600 dark:text-slate-300">{h.note || h.action}</span>
              </div>
              <span className="text-slate-400 font-mono shrink-0">{formatVietnameseDateTime(h.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

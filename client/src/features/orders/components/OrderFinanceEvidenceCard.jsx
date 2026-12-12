import React from 'react';
import { Link } from 'react-router-dom';
import Badge from '../../../components/ui/Badge';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { effectiveOrderPrice } from '../constants/orderFsm';

export default function OrderFinanceEvidenceCard({ order }) {
  const estimated = Number(order.estimatedPrice ?? 0);
  const final = effectiveOrderPrice(order);
  const extraFee = Number(order.additionalFee ?? Math.max(0, final - estimated));
  const images = order.images || [];
  const history = order.statusHistory || [];
  const disputes = order.supportTickets || [];

  return (
    <div className="space-y-3 text-xs">
      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2">
        <p className="font-bold text-slate-900 dark:text-white">Giá trị, Thanh toán &amp; Hoa hồng</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div><span className="text-slate-400">Giá dự kiến</span><p className="font-mono font-semibold">{formatCurrency(estimated)}</p></div>
          <div><span className="text-slate-400">Phát sinh</span><p className="font-mono font-semibold">{formatCurrency(extraFee)}</p></div>
          <div><span className="text-slate-400">Giá cuối</span><p className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(final)}</p></div>
          <div>
            <span className="text-slate-400">Hoa hồng FixGo</span>
            <p className="font-mono font-bold text-blue-600 dark:text-blue-400">
              {order.commissionRecord ? formatCurrency(order.commissionRecord.commissionAmount) : `${order.commissionPercent ?? 15}% (chưa chốt)`}
            </p>
          </div>
        </div>
        {Number(order.voucherDiscount || 0) > 0 && <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-200 space-y-1">
          <p>Voucher {order.voucherCode}: FixGo tài trợ {formatCurrency(Math.min(final, Number(order.voucherDiscount)))}.</p>
          <p>Khách trả: <strong>{formatCurrency(Math.max(0, final - Number(order.voucherDiscount)))}</strong>. Khoản giảm được bù vào ví thợ khi thanh toán.</p>
        </div>}
        <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center gap-2 text-[11px]">
          <span>Thanh toán:</span>
          {order.payment ? (
            <>
              <Badge tone="neutral">{order.payment.method}</Badge>
              <Badge tone={order.payment.status === 'PAID' ? 'success' : 'warning'}>{order.payment.status}</Badge>
              <span className="font-mono">{formatCurrency(order.payment.amount)}</span>
            </>
          ) : (
            <Badge tone="neutral">Chưa phát sinh giao dịch</Badge>
          )}
        </div>
      </div>

      {disputes.length > 0 && (
        <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-rose-700 dark:text-rose-300">
            Có {disputes.length} phiếu khiếu nại/hỗ trợ liên quan ({disputes[0].ticketCode})
          </span>
          <Link to="/admin/disputes" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
            Mở Khiếu nại &amp; Tranh chấp
          </Link>
        </div>
      )}

      {images.length > 0 && (
        <div className="space-y-1.5">
          <p className="font-bold text-slate-800 dark:text-slate-200">Ảnh hiện trường ({images.length})</p>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {images.map((img) => (
              <a key={img.id} href={img.imageUrl} target="_blank" rel="noreferrer" className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 block">
                <img src={img.imageUrl} alt={img.type || 'ORDER'} className="w-full h-16 object-cover" />
                <span className="block text-[10px] text-center py-0.5 bg-slate-100 dark:bg-slate-800">{img.type}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="space-y-1">
          <p className="font-bold text-slate-800 dark:text-slate-200">Lịch sử trạng thái ({history.length})</p>
          <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
            {history.map((h) => (
              <div key={h.id} className="flex justify-between gap-2 text-[11px] px-2 py-1 rounded bg-slate-50 dark:bg-slate-800/50">
                <span><strong>{h.fromStatus || 'NEW'} → {h.toStatus}</strong> {h.note ? `• ${h.note}` : ''}</span>
                <span className="font-mono text-slate-400 shrink-0">{formatVietnameseDateTime(h.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

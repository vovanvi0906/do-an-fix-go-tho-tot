import React from 'react';
import { AlertOctagon, PlusCircle } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

export default function UnlinkedDisputeOrders({ orders = [], mutating, onCreateFromOrder }) {
  if (!orders.length) return null;

  return (
    <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
        <AlertOctagon className="w-4 h-4 shrink-0" />
        <span>Phát hiện {orders.length} đơn hàng ở trạng thái DISPUTED chưa có hồ sơ xử lý</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {orders.map((o) => (
          <div
            key={o.id}
            className="p-2.5 rounded-xl bg-white dark:bg-[#0f172a] border border-amber-200/70 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
          >
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 dark:text-white truncate">
                #{o.id.slice(0, 8)} • {o.service?.name || 'Dịch vụ'}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                Khách: {o.customer?.name || 'N/A'} • Thợ: {o.worker?.fullName || 'N/A'} • {formatVietnameseDateTime(o.createdAt)}
              </p>
            </div>
            <Button size="sm" variant="primary" loading={mutating} onClick={() => onCreateFromOrder(o.id)}>
              <PlusCircle className="w-3.5 h-3.5" />
              Lập hồ sơ
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

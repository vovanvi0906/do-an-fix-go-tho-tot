import React from 'react';
import { Eye, Trash2 } from 'lucide-react';
import useOrdersManagement from '../hooks/useOrdersManagement';
import OrdersFiltersBar from '../components/OrdersFiltersBar';
import OrderDetailModal from '../components/OrderDetailModal';
import CancelOrderModal from '../components/CancelOrderModal';
import DataTable from '../../../components/table/DataTable';
import Pagination from '../../../components/ui/Pagination';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import ErrorState from '../../../components/feedback/ErrorState';
import ToastBanner from '../../../components/feedback/ToastBanner';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { ORDER_STATUS_META, effectiveOrderPrice } from '../constants/orderFsm';

export default function OrdersManagementPage() {
  const {
    orders, categories, pagination, filters, loading, error,
    detailOrder, setDetailOrder, cancelOrderTarget, setCancelOrderTarget,
    mutating, toast, setToast, updateFilter, loadOrders, openDetail, updateOrderStatus, cancelOrder,
  } = useOrdersManagement();

  const columns = [
    { key: 'id', title: 'Mã đơn', render: (o) => <span className="font-mono font-bold text-blue-600 dark:text-blue-400">#{o.id.slice(0, 8)}</span> },
    { key: 'service', title: 'Dịch vụ', render: (o) => <div><p className="font-semibold text-slate-900 dark:text-white">{o.service?.name || 'Dịch vụ'}</p><p className="text-[10.5px] text-slate-400 truncate max-w-[180px]">{o.addressText || o.address?.street || ''}</p></div> },
    { key: 'parties', title: 'Khách / Thợ', render: (o) => <div><p className="font-medium text-slate-800 dark:text-slate-200">{o.customer?.name || 'N/A'}</p><p className="text-[11px] text-slate-500">Thợ: {o.worker?.fullName || 'Chưa gán'}</p></div> },
    { key: 'price', title: 'Giá trị & PTTT', render: (o) => <div><p className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(effectiveOrderPrice(o))}</p><p className="text-[10.5px] text-slate-500">{o.payment ? `${o.payment.method} (${o.payment.status})` : 'Chưa thanh toán'}</p></div> },
    { key: 'status', title: 'Trạng thái', render: (o) => { const m = ORDER_STATUS_META[o.status] || { label: o.status, tone: 'neutral' }; return <Badge tone={m.tone} dot>{m.label}</Badge>; } },
    { key: 'createdAt', title: 'Thời gian', cellClassName: 'text-[11px] text-slate-500', render: (o) => formatVietnameseDateTime(o.createdAt) },
    {
      key: 'actions',
      title: 'Thao tác',
      render: (o) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openDetail(o); }}>
            <Eye className="w-3.5 h-3.5" />
            Chi tiết
          </Button>
          {!['COMPLETED', 'PAID', 'CANCELLED', 'DISPUTED'].includes(o.status) && (
            <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setCancelOrderTarget(o); }} aria-label="Hủy đơn">
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Quản lý đơn hàng</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Giám sát vòng đời dịch vụ, giá cuối cùng, giao dịch thanh toán và hoa hồng theo chuẩn FSM.</p>
      </div>
      {error && <ErrorState message={error} onRetry={loadOrders} />}
      <OrdersFiltersBar filters={filters} categories={categories} loading={loading} onChange={updateFilter} onRefresh={loadOrders} />
      <div className="rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col">
        <DataTable columns={columns} rows={orders} loading={loading} onRowClick={openDetail} emptyTitle="Chưa có đơn hàng nào khớp bộ lọc" />
        <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} limit={pagination.limit} currentCount={orders.length} loading={loading} label="đơn hàng" onPageChange={(page) => updateFilter({ page })} />
      </div>
      <OrderDetailModal isOpen={Boolean(detailOrder)} order={detailOrder} mutating={mutating} onClose={() => setDetailOrder(null)} onUpdateStatus={updateOrderStatus} onCancelOrder={setCancelOrderTarget} />
      <CancelOrderModal isOpen={Boolean(cancelOrderTarget)} orderId={cancelOrderTarget?.id} isSubmitting={mutating} onClose={() => setCancelOrderTarget(null)} onConfirm={cancelOrder} />
    </div>
  );
}

import React from 'react';
import { Eye } from 'lucide-react';
import DataTable from '../../../components/table/DataTable';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Pagination from '../../../components/ui/Pagination';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

const STATUS_TONE = {
  PAID: 'success',
  PENDING: 'warning',
  FAILED: 'danger',
  REFUNDED: 'neutral',
};

export default function CommissionTable({
  rows,
  pagination,
  loading,
  onPageChange,
  onSelectRow,
}) {
  const columns = [
    {
      key: 'orderId',
      title: 'Mã đơn',
      render: (r) => <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">#{r.orderId.slice(0, 8)}</span>,
    },
    {
      key: 'worker',
      title: 'Thợ thực hiện',
      render: (r) => <span className="font-medium text-slate-900 dark:text-white">{r.worker?.fullName || 'Chưa gán'}</span>,
    },
    {
      key: 'service',
      title: 'Danh mục / Dịch vụ',
      render: (r) => (
        <div className="min-w-[140px]">
          <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{r.service?.name || 'Dịch vụ'}</p>
          <p className="text-[10.5px] text-slate-400">{r.category?.name || 'Khác'}</p>
        </div>
      ),
    },
    {
      key: 'grossAmount',
      title: 'Tổng tiền',
      cellClassName: 'font-mono text-right text-slate-700 dark:text-slate-200 whitespace-nowrap',
      render: (r) => formatCurrency(r.grossAmount),
    },
    {
      key: 'commissionPercent',
      title: 'Tỷ lệ',
      cellClassName: 'font-mono text-center',
      render: (r) => <Badge tone="info">{r.commissionPercent}%</Badge>,
    },
    {
      key: 'commissionAmount',
      title: 'Hoa hồng',
      cellClassName: 'font-mono font-bold text-right text-blue-600 dark:text-blue-400 whitespace-nowrap',
      render: (r) => formatCurrency(r.commissionAmount),
    },
    {
      key: 'workerEarnings',
      title: 'Thợ nhận ròng',
      cellClassName: 'font-mono text-right text-emerald-600 dark:text-emerald-400 whitespace-nowrap',
      render: (r) => formatCurrency(r.workerEarnings),
    },
    {
      key: 'payment',
      title: 'Thanh toán',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Badge tone="neutral">{r.paymentMethod}</Badge>
          <Badge tone={STATUS_TONE[r.paymentStatus] || 'neutral'}>{r.paymentStatus}</Badge>
        </div>
      ),
    },
    {
      key: 'createdAt',
      title: 'Ghi nhận',
      cellClassName: 'text-[11px] text-slate-500 whitespace-nowrap',
      render: (r) => formatVietnameseDateTime(r.paidAt || r.createdAt),
    },
    {
      key: 'actions',
      title: '',
      render: (r) => (
        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); onSelectRow(r); }}>
          <Eye className="w-3.5 h-3.5" />
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <div className="rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col">
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRowClick={onSelectRow}
        emptyTitle="Chưa có bản ghi hoa hồng"
        emptyDescription="Thay đổi bộ lọc hoặc kiểm tra đơn đã hoàn thành."
      />
      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        currentCount={rows.length}
        loading={loading}
        label="bản ghi hoa hồng"
        onPageChange={onPageChange}
      />
    </div>
  );
}

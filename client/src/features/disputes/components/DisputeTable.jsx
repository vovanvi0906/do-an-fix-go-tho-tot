import React from 'react';
import { Eye } from 'lucide-react';
import DataTable from '../../../components/table/DataTable';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Pagination from '../../../components/ui/Pagination';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { STAGE_LABELS, labelForClassification, metaForPriority } from '../constants/disputeConstants';

export default function DisputeTable({ rows, pagination, loading, onPageChange, onSelectRow }) {
  const columns = [
    {
      key: 'ticketCode',
      title: 'Mã KN / Đơn',
      render: (r) => (
        <div>
          <p className="font-mono font-bold text-slate-900 dark:text-white">{r.ticketCode}</p>
          {r.order && <p className="text-[10.5px] font-mono text-blue-600 dark:text-blue-400">#{r.order.id.slice(0, 8)}</p>}
        </div>
      ),
    },
    {
      key: 'parties',
      title: 'Các bên liên quan',
      render: (r) => (
        <div className="min-w-[150px]">
          <p className="font-medium text-slate-900 dark:text-white">Gửi: {r.requester?.name || 'N/A'}</p>
          <p className="text-[11px] text-slate-500">Thợ: {r.order?.worker?.fullName || 'Chưa gắn đơn'}</p>
        </div>
      ),
    },
    {
      key: 'disputeType',
      title: 'Phân loại',
      render: (r) => <Badge tone="neutral">{labelForClassification(r.disputeType)}</Badge>,
    },
    {
      key: 'priority',
      title: 'Ưu tiên',
      render: (r) => {
        const meta = metaForPriority(r.priority);
        return <Badge tone={meta.tone} dot>{meta.label}</Badge>;
      },
    },
    {
      key: 'stage',
      title: 'Trạng thái',
      render: (r) => {
        const meta = STAGE_LABELS[r.stage] || STAGE_LABELS.OPEN;
        return (
          <div className="flex items-center gap-1.5">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            {r.overdue && <Badge tone="danger">Quá hạn</Badge>}
          </div>
        );
      },
    },
    {
      key: 'assignedAdmin',
      title: 'Phụ trách',
      render: (r) => (
        <span className="text-slate-700 dark:text-slate-300">
          {r.assignedAdmin?.name || 'Chưa phân công'}
        </span>
      ),
    },
    {
      key: 'updatedAt',
      title: 'Cập nhật',
      cellClassName: 'text-[11px] text-slate-500 whitespace-nowrap',
      render: (r) => formatVietnameseDateTime(r.lastActivityAt || r.updatedAt),
    },
    {
      key: 'actions',
      title: '',
      render: (r) => (
        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); onSelectRow(r); }}>
          <Eye className="w-3.5 h-3.5" />
          Xử lý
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
        emptyTitle="Chưa có hồ sơ khiếu nại & tranh chấp"
        emptyDescription="Không có khiếu nại nào khớp điều kiện lọc hiện tại."
      />
      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        currentCount={rows.length}
        loading={loading}
        label="hồ sơ tranh chấp"
        onPageChange={onPageChange}
      />
    </div>
  );
}

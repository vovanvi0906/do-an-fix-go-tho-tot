import React from 'react';
import { RefreshCw, Search } from 'lucide-react';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import Button from '../../../components/ui/Button';
import { CLASSIFICATION_OPTIONS, PRIORITY_OPTIONS, STAGE_LABELS } from '../constants/disputeConstants';

export default function DisputeFilters({ filters, assignees = [], loading, onChange, onRefresh }) {
  const stageOpts = [
    { value: 'ALL', label: 'Tất cả trạng thái' },
    ...Object.entries(STAGE_LABELS).map(([k, v]) => ({ value: k, label: v.label })),
  ];
  const typeOpts = [{ value: 'ALL', label: 'Tất cả phân loại' }, ...CLASSIFICATION_OPTIONS];
  const priorityOpts = [{ value: 'ALL', label: 'Tất cả ưu tiên' }, ...PRIORITY_OPTIONS];
  const assigneeOpts = [
    { value: 'ALL', label: 'Tất cả phụ trách' },
    { value: 'UNASSIGNED', label: 'Chưa phân công' },
    ...assignees.map((a) => ({ value: a.id, label: a.name })),
  ];

  return (
    <div className="p-3 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
      <div className="flex-1 min-w-[200px]">
        <Input
          icon={Search}
          placeholder="Tìm mã khiếu nại, mã đơn, tên khách hoặc thợ..."
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </div>
      <Dropdown aria-label="Trạng thái" value={filters.stage} options={stageOpts} onChange={(e) => onChange({ stage: e.target.value })} />
      <Dropdown aria-label="Phân loại" value={filters.disputeType} options={typeOpts} onChange={(e) => onChange({ disputeType: e.target.value })} />
      <Dropdown aria-label="Mức ưu tiên" value={filters.priority} options={priorityOpts} onChange={(e) => onChange({ priority: e.target.value })} />
      <Dropdown aria-label="Người phụ trách" value={filters.assignedAdminId} options={assigneeOpts} onChange={(e) => onChange({ assignedAdminId: e.target.value })} />
      <Input type="date" aria-label="Từ ngày" value={filters.dateFrom} onChange={(e) => onChange({ dateFrom: e.target.value })} className="w-34" />
      <Input type="date" aria-label="Đến ngày" value={filters.dateTo} onChange={(e) => onChange({ dateTo: e.target.value })} className="w-34" />
      <Button size="sm" variant="secondary" onClick={onRefresh} disabled={loading} className="ml-auto">
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        Làm mới
      </Button>
    </div>
  );
}

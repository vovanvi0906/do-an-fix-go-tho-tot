import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import financeService from '../financeService';
import DataTable from '../../../components/table/DataTable';
import Pagination from '../../../components/ui/Pagination';
import Badge from '../../../components/ui/Badge';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import Button from '../../../components/ui/Button';
import ErrorState from '../../../components/feedback/ErrorState';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

const TYPE_OPTS = [
  { value: 'ALL', label: 'Tất cả loại giao dịch' },
  { value: 'DEPOSIT', label: 'Nạp ví (DEPOSIT)' },
  { value: 'WITHDRAW', label: 'Rút ví (WITHDRAW)' },
  { value: 'COMMISSION', label: 'Khấu trừ hoa hồng (COMMISSION)' },
  { value: 'BONUS', label: 'Cộng thưởng (BONUS)' },
  { value: 'PENALTY', label: 'Thu phí / Phạt (PENALTY)' },
  { value: 'REFUND', label: 'Hoàn (REFUND)' },
];

export default function GlobalLedgerTab() {
  const [filters, setFilters] = useState({ type: 'ALL', search: '', page: 1, limit: 15 });
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await financeService.getLedger(filters);
      setRows(res?.data || []);
      if (res?.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(err?.response?.data?.message || 'Không tải được sổ giao dịch ví.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { void load(); }, [load]);

  const columns = [
    { key: 'worker', title: 'Thợ', render: (r) => <span className="font-semibold text-slate-900 dark:text-white">{r.worker?.fullName || 'N/A'}</span> },
    { key: 'type', title: 'Loại', render: (r) => <Badge tone={r.amount >= 0 ? 'success' : 'warning'}>{r.type}</Badge> },
    { key: 'amount', title: 'Biến động', cellClassName: 'font-mono font-bold text-right', render: (r) => <span className={r.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{r.amount > 0 ? '+' : ''}{formatCurrency(r.amount)}</span> },
    { key: 'balanceRange', title: 'Số dư trước → sau', cellClassName: 'font-mono text-[11px] text-slate-500', render: (r) => r.balanceBefore != null ? `${formatCurrency(r.balanceBefore)} → ${formatCurrency(r.balanceAfter)}` : '—' },
    { key: 'note', title: 'Diễn giải', render: (r) => <span className="text-slate-700 dark:text-slate-300">{r.note || r.orderId || '—'}</span> },
    { key: 'createdAt', title: 'Thời gian', cellClassName: 'text-[11px] text-slate-500', render: (r) => formatVietnameseDateTime(r.createdAt) },
  ];

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#111c2e] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-[200px]">
          <Input icon={Search} placeholder="Tìm tên thợ, mã đơn, diễn giải, idempotencyKey..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))} />
        </div>
        <Dropdown value={filters.type} options={TYPE_OPTS} onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value, page: 1 }))} />
        <Button size="sm" variant="secondary" onClick={load} disabled={loading}><RefreshCw className="w-3.5 h-3.5" /> Làm mới</Button>
      </div>
      {error && <ErrorState message={error} onRetry={load} />}
      <DataTable columns={columns} rows={rows} loading={loading} emptyTitle="Chưa có biến động sổ ví" />
      <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} limit={pagination.limit} currentCount={rows.length} loading={loading} label="bút toán" onPageChange={(page) => setFilters((p) => ({ ...p, page }))} />
    </div>
  );
}

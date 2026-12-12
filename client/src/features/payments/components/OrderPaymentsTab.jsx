import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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

export default function OrderPaymentsTab() {
  const [filters, setFilters] = useState({ status: 'ALL', method: 'ALL', search: '', page: 1, limit: 12 });
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await financeService.getPayments(filters);
      setRows(res?.data || []);
      if (res?.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(err?.response?.data?.message || 'Không tải được giao dịch đơn hàng.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { void load(); }, [load]);

  const columns = [
    { key: 'orderId', title: 'Đơn hàng', render: (r) => <Link to={`/admin/orders?search=${r.orderId}`} className="font-mono font-semibold text-blue-600 hover:underline">#{r.orderId.slice(0, 8)}</Link> },
    { key: 'parties', title: 'Khách / Thợ', render: (r) => <div><p className="font-medium text-slate-900 dark:text-white">{r.customer?.name || 'Khách'}</p><p className="text-[11px] text-slate-500">Thợ: {r.worker?.fullName || 'N/A'}</p></div> },
    { key: 'amount', title: 'Tổng tiền', cellClassName: 'font-mono font-semibold text-right', render: (r) => formatCurrency(r.amount) },
    { key: 'commission', title: 'Hoa hồng', cellClassName: 'font-mono text-right text-blue-600 dark:text-blue-400', render: (r) => formatCurrency(r.commissionAmount) },
    { key: 'payout', title: 'Thợ thực nhận', cellClassName: 'font-mono text-right text-emerald-600 dark:text-emerald-400', render: (r) => formatCurrency(r.workerPayoutAmount) },
    { key: 'method', title: 'Phương thức', render: (r) => <Badge tone="neutral">{r.method}</Badge> },
    { key: 'status', title: 'Trạng thái', render: (r) => <Badge tone={r.status === 'PAID' ? 'success' : r.status === 'FAILED' ? 'danger' : 'warning'}>{r.status}</Badge> },
    { key: 'settlementModel', title: 'Dòng tiền', render: () => <span className="text-[11px] text-slate-500">Khách trả thợ trực tiếp</span> },
    { key: 'paidAt', title: 'Thời gian', cellClassName: 'text-[11px] text-slate-500', render: (r) => formatVietnameseDateTime(r.paidAt || r.createdAt) },
  ];

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#111c2e] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-[200px]">
          <Input icon={Search} placeholder="Tìm mã đơn, mã giao dịch, tên khách hoặc thợ..." value={filters.search} onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))} />
        </div>
        <Dropdown value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))} options={[{ value: 'ALL', label: 'Tất cả trạng thái' }, { value: 'PAID', label: 'PAID' }, { value: 'PENDING', label: 'PENDING' }, { value: 'FAILED', label: 'FAILED' }, { value: 'REFUNDED', label: 'REFUNDED' }]} />
        <Dropdown value={filters.method} onChange={(e) => setFilters((p) => ({ ...p, method: e.target.value, page: 1 }))} options={[{ value: 'ALL', label: 'Tất cả PTTT' }, { value: 'CASH', label: 'CASH' }, { value: 'BANK_TRANSFER', label: 'BANK_TRANSFER' }, { value: 'VNPAY', label: 'VNPAY' }, { value: 'MOMO', label: 'MOMO' }]} />
        <Button size="sm" variant="secondary" onClick={load} disabled={loading}><RefreshCw className="w-3.5 h-3.5" /> Làm mới</Button>
      </div>
      {error && <ErrorState message={error} onRetry={load} />}
      <DataTable columns={columns} rows={rows} loading={loading} emptyTitle="Chưa có giao dịch đơn hàng" />
      <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} limit={pagination.limit} currentCount={rows.length} loading={loading} label="giao dịch" onPageChange={(page) => setFilters((p) => ({ ...p, page }))} />
    </div>
  );
}

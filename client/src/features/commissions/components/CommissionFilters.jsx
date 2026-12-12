import React from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import Button from '../../../components/ui/Button';

const TIME_OPTIONS = [
  { value: '7d', label: '7 ngày qua' },
  { value: '30d', label: '30 ngày qua' },
  { value: '90d', label: '90 ngày qua' },
  { value: 'all', label: 'Toàn thời gian' },
];

const METHOD_OPTIONS = [
  { value: 'ALL', label: 'Tất cả PTTT' },
  { value: 'CASH', label: 'Tiền mặt (CASH)' },
  { value: 'BANK_TRANSFER', label: 'Chuyển khoản' },
  { value: 'VNPAY', label: 'VNPay' },
  { value: 'MOMO', label: 'MoMo' },
  { value: 'ZALOPAY', label: 'ZaloPay' },
  { value: 'VIETQR', label: 'VietQR' },
];

export default function CommissionFilters({
  filters,
  categories = [],
  loading,
  exporting,
  onChange,
  onRefresh,
  onExportCsv,
}) {
  const categoryOptions = [
    { value: 'ALL', label: 'Tất cả danh mục' },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <div className="p-3 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
      <div className="flex-1 min-w-[200px]">
        <Input
          icon={Search}
          placeholder="Tìm theo mã đơn, tên thợ hoặc dịch vụ..."
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </div>
      <Dropdown
        aria-label="Khoảng thời gian"
        value={filters.dateFrom || filters.dateTo ? 'custom' : filters.timeRange}
        options={[...TIME_OPTIONS, { value: 'custom', label: 'Tùy chọn ngày' }]}
        onChange={(e) => {
          const val = e.target.value;
          if (val !== 'custom') onChange({ timeRange: val, dateFrom: '', dateTo: '' });
        }}
      />
      <Input
        type="date"
        aria-label="Từ ngày"
        value={filters.dateFrom}
        onChange={(e) => onChange({ dateFrom: e.target.value, timeRange: 'all' })}
        className="w-34"
      />
      <Input
        type="date"
        aria-label="Đến ngày"
        value={filters.dateTo}
        onChange={(e) => onChange({ dateTo: e.target.value, timeRange: 'all' })}
        className="w-34"
      />
      <Dropdown
        aria-label="Danh mục"
        value={filters.categoryId}
        options={categoryOptions}
        onChange={(e) => onChange({ categoryId: e.target.value })}
      />
      <Dropdown
        aria-label="Phương thức thanh toán"
        value={filters.paymentMethod}
        options={METHOD_OPTIONS}
        onChange={(e) => onChange({ paymentMethod: e.target.value })}
      />
      <div className="flex items-center gap-2 ml-auto">
        <Button variant="secondary" size="sm" onClick={onRefresh} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </Button>
        <Button variant="primary" size="sm" onClick={onExportCsv} loading={exporting}>
          <Download className="w-3.5 h-3.5" />
          Xuất CSV
        </Button>
      </div>
    </div>
  );
}

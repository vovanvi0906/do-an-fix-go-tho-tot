import React from 'react';
import { RefreshCw, Search } from 'lucide-react';
import Input from '../../../components/ui/Input';
import Dropdown from '../../../components/ui/Dropdown';
import Button from '../../../components/ui/Button';

const STATUS_OPTS = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'SEARCHING', label: 'Đang tìm thợ' },
  { value: 'IN_PROGRESS', label: 'Đang thực hiện' },
  { value: 'AWAITING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'DISPUTED', label: 'Đang tranh chấp' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const METHOD_OPTS = [
  { value: 'ALL', label: 'Tất cả PTTT' },
  { value: 'CASH', label: 'Tiền mặt (CASH)' },
  { value: 'BANK_TRANSFER', label: 'Chuyển khoản' },
  { value: 'VNPAY', label: 'VNPay' },
  { value: 'MOMO', label: 'MoMo' },
];

export default function OrdersFiltersBar({ filters, categories = [], loading, onChange, onRefresh }) {
  const catOpts = [
    { value: 'ALL', label: 'Tất cả danh mục' },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <div className="p-3 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-2">
      <div className="flex-1 min-w-[200px]">
        <Input icon={Search} placeholder="Tìm mã đơn, tên khách, thợ, địa chỉ..." value={filters.search} onChange={(e) => onChange({ search: e.target.value })} />
      </div>
      <Dropdown aria-label="Trạng thái đơn" value={filters.status} options={STATUS_OPTS} onChange={(e) => onChange({ status: e.target.value })} />
      <Dropdown aria-label="Danh mục" value={filters.categoryId} options={catOpts} onChange={(e) => onChange({ categoryId: e.target.value })} />
      <Dropdown aria-label="Phương thức thanh toán" value={filters.paymentMethod} options={METHOD_OPTS} onChange={(e) => onChange({ paymentMethod: e.target.value })} />
      <Input type="date" aria-label="Từ ngày" value={filters.dateFrom} onChange={(e) => onChange({ dateFrom: e.target.value })} className="w-34" />
      <Input type="date" aria-label="Đến ngày" value={filters.dateTo} onChange={(e) => onChange({ dateTo: e.target.value })} className="w-34" />
      <Button size="sm" variant="secondary" onClick={onRefresh} disabled={loading} className="ml-auto">
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        Làm mới
      </Button>
    </div>
  );
}

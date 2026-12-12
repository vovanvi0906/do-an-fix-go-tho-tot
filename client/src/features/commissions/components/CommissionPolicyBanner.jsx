import React from 'react';
import { Link } from 'react-router-dom';
import { Info, Settings, ShieldAlert } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

export default function CommissionPolicyBanner({ policy, onEdit }) {
  if (!policy) return null;
  const mismatch = Number(policy.configuredRate) !== Number(policy.effectiveOrderRate);

  return (
    <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-800/60 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <div className="p-2 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
          <Info className="w-4 h-4" />
        </div>
        <div className="space-y-1 min-w-0 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900 dark:text-white">
              Chính sách hoa hồng hiện hành: {policy.configuredRate}%
            </span>
            <Badge tone="info" dot>
              Đang áp dụng đơn mới: {policy.effectiveOrderRate}%
            </Badge>
            <Badge tone="neutral">
              Số dư ký quỹ tối thiểu: {formatCurrency(policy.minimumBalance)}
            </Badge>
            {policy.snapshotImmutable && (
              <Badge tone="success">Snapshot cố định theo từng đơn</Badge>
            )}
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {policy.enforcementNote}
            {policy.updatedAt ? ` • Cập nhật: ${formatVietnameseDateTime(policy.updatedAt)}` : ''}
          </p>
          {mismatch && (
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              Lưu ý: OrdersService hiện giữ mức thực thi {policy.effectiveOrderRate}% ở Backend.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
      {onEdit && <Button onClick={onEdit}><Settings className="w-3.5 h-3.5" />Chỉnh tỷ lệ hoa hồng</Button>}
      <Link
        to="/admin/settings"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
      >
        <Settings className="w-3.5 h-3.5" />
        Cấu hình khác
      </Link>
      </div>
    </div>
  );
}

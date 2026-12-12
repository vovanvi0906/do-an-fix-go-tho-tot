import React from 'react';
import { Banknote, CheckCircle2, Clock3, LifeBuoy, Percent, ShoppingBag } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatCurrency';

function GrowthBadge({ value }) {
  if (value === null || value === undefined) return <span className="text-[11px] text-slate-400">Chưa có kỳ trước</span>;
  const pos = Number(value) >= 0;
  return (
    <span className={`text-[11px] font-semibold ${pos ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
      {pos ? `+${value}%` : `${value}%`} so với kỳ trước
    </span>
  );
}

export default function AnalyticsKpis({ overview }) {
  const support = overview?.supportSummary || {};

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Tổng GMV trong kỳ</span>
            <Banknote className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">{formatCurrency(overview?.totalGmv ?? 0)}</p>
          <GrowthBadge value={overview?.gmvGrowth} />
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Hoa hồng ghi nhận (FixGo)</span>
            <Percent className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400">{formatCurrency(overview?.totalCommission ?? overview?.totalRevenue ?? 0)}</p>
          <GrowthBadge value={overview?.revenueGrowth} />
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Tổng đơn &amp; Giá trị TB</span>
            <ShoppingBag className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">
            {overview?.totalOrders ?? 0} đơn • {formatCurrency(overview?.avgOrderValue ?? 0)}
          </p>
          <GrowthBadge value={overview?.ordersGrowth} />
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Tỷ lệ hoàn thành &amp; thanh toán</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {overview?.completionRate ?? 0}% • TT {overview?.paymentSuccessRate ?? 0}%
          </p>
          <p className="text-[11px] text-slate-500">
            {overview?.activeWorkers ?? 0}/{overview?.totalWorkers ?? 0} thợ đang online
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <span className="text-slate-500">Hoàn thành / Hủy</span>
          <strong className="font-mono text-slate-900 dark:text-white">{overview?.completedOrders ?? 0} / {overview?.cancelledOrders ?? 0}</strong>
        </div>
        <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <span className="text-slate-500">Đơn tranh chấp</span>
          <strong className="font-mono text-rose-600">{overview?.disputedOrders ?? 0}</strong>
        </div>
        <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <span className="text-slate-500 flex items-center gap-1"><Clock3 className="w-3.5 h-3.5" /> Xử lý TB</span>
          <strong className="font-mono text-slate-900 dark:text-white">{overview?.avgProcessingMinutes ?? 0} phút</strong>
        </div>
        <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <span className="text-slate-500 flex items-center gap-1"><LifeBuoy className="w-3.5 h-3.5" /> Ticket / KN / GY</span>
          <strong className="font-mono text-slate-900 dark:text-white">{support.tickets ?? 0} / {support.disputes ?? 0} / {support.feedbacks ?? 0}</strong>
        </div>
      </div>
    </div>
  );
}

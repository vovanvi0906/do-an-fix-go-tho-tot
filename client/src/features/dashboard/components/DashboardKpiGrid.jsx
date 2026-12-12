import React from 'react';
import { Banknote, Briefcase, Clock3, Percent, ShoppingBag, Users } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatCurrency';

export default function DashboardKpiGrid({ overview, loading }) {
  if (loading && !overview) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((k) => (
          <div key={k} className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
        ))}
      </div>
    );
  }

  const growthOrders = overview?.growth?.orders;
  const gmv = overview?.totalGmv ?? 0;
  const commission = overview?.totalCommission ?? overview?.totalRevenue ?? 0;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Người dùng hệ thống</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white">{overview?.totalUsers ?? 0}</p>
          <p className="text-[11px] text-slate-500">
            {overview?.totalCustomers ?? 0} khách • {overview?.totalWorkers ?? 0} thợ duyệt
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Hoạt động thợ &amp; đơn hôm nay</span>
            <Briefcase className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {overview?.onlineWorkers ?? 0} <span className="text-xs font-normal text-slate-400">online</span>
          </p>
          <p className="text-[11px] text-slate-500">
            {overview?.busyWorkers ?? 0} đang làm việc • {overview?.todayOrders ?? 0} đơn hôm nay
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Tổng giá trị đơn (GMV)</span>
            <Banknote className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">{formatCurrency(gmv)}</p>
          <p className="text-[11px] text-slate-500">Tiền dịch vụ khách thanh toán (khác doanh thu FixGo)</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Hoa hồng đã ghi nhận</span>
            <Percent className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400">{formatCurrency(commission)}</p>
          <p className="text-[11px] text-slate-500">
            Từ CommissionRecord {growthOrders != null ? `• Đơn kỳ này ${growthOrders > 0 ? `+${growthOrders}%` : `${growthOrders}%`}` : ''}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
        {[
          { label: 'Tổng đơn lịch sử', val: overview?.totalOrders ?? 0, icon: ShoppingBag },
          { label: 'Đang xử lý', val: overview?.activeOrders ?? 0, icon: Clock3 },
          { label: 'Chờ thanh toán', val: overview?.awaitingPaymentOrders ?? 0, icon: Clock3 },
          { label: 'Hoàn thành (kỳ)', val: overview?.completedOrders ?? 0, icon: ShoppingBag },
          { label: 'Đã hủy (kỳ)', val: overview?.cancelledOrders ?? 0, icon: ShoppingBag },
        ].map((item) => (
          <div key={item.label} className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">{item.label}</span>
            <strong className="font-mono text-sm text-slate-900 dark:text-white">{item.val}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

import React from 'react';
import { Download, RefreshCw, ShieldCheck } from 'lucide-react';
import useAnalytics from '../hooks/useAnalytics';
import AnalyticsKpis from '../components/AnalyticsKpis';
import RevenueChart from '../components/RevenueChart';
import TopWorkersCard from '../components/TopWorkersCard';
import CategoryDistributionCard from '../components/CategoryDistributionCard';
import ErrorState from '../../../components/feedback/ErrorState';
import ToastBanner from '../../../components/feedback/ToastBanner';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

const RANGES = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7days', label: '7 ngày qua' },
  { key: 'month', label: 'Tháng này' },
  { key: 'year', label: 'Năm nay' },
];

export default function AnalyticsPage() {
  const {
    timeRange, setTimeRange, dateFrom, setDateFrom, dateTo, setDateTo,
    overview, revenueData, distribution, topWorkers,
    loading, exporting, error, toast, setToast, refresh, handleExport,
  } = useAnalytics();

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            Báo cáo &amp; Thống kê vận hành
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Phân tích GMV, hoa hồng FixGo, hiệu suất đơn hàng và đối tác từ dữ liệu PostgreSQL thực tế.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => { setDateFrom(''); setDateTo(''); setTimeRange(r.key); }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  !dateFrom && !dateTo && timeRange === r.key
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <Input type="date" aria-label="Từ ngày" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-34" />
          <Input type="date" aria-label="Đến ngày" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-34" />
          <Button size="sm" variant="secondary" onClick={refresh} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
          <Button size="sm" variant="primary" onClick={handleExport} loading={exporting}>
            <Download className="w-3.5 h-3.5" />
            Xuất CSV
          </Button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={refresh} />}

      <AnalyticsKpis overview={overview} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 space-y-4">
          <RevenueChart
            points={revenueData?.points || []}
            totalRevenue={revenueData?.totalRevenue || overview?.totalCommission || 0}
            timeRange={timeRange}
            growthPercent={overview?.revenueGrowth}
          />
          <CategoryDistributionCard distribution={distribution} />
        </div>
        <div className="lg:col-span-4 space-y-4">
          <TopWorkersCard workers={topWorkers} />
          <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Chuẩn ghi nhận kế toán</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              GMV là tổng tiền khách hàng chi trả cho thợ/dịch vụ. Hoa hồng FixGo tính từ{' '}
              <code className="font-mono">CommissionRecord</code> (chỉ ghi nhận khi đơn đã có Payment hợp lệ).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

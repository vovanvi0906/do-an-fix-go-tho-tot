import React from 'react';
import { RefreshCw } from 'lucide-react';
import useDashboardData from '../hooks/useDashboardData';
import DashboardKpiGrid from '../components/DashboardKpiGrid';
import PendingQueuesCard from '../components/PendingQueuesCard';
import ServiceDistributionChart from '../components/ServiceDistributionChart';
import RecentActivityTimeline from '../components/RecentActivityTimeline';
import ErrorState from '../../../components/feedback/ErrorState';
import Button from '../../../components/ui/Button';

const TIMEFRAMES = [
  { key: 'today', label: 'Hôm nay' },
  { key: 'week', label: '7 ngày qua' },
  { key: 'month', label: '30 ngày qua' },
];

export default function DashboardPage() {
  const {
    overview,
    activities,
    distribution,
    totalOrdersDistribution,
    loading,
    refreshing,
    error,
    timeframe,
    setTimeframe,
    refetch,
  } = useDashboardData('month');

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            Tổng quan hệ thống FixGo
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Số liệu vận hành và tài chính thời gian thực từ Backend &amp; PostgreSQL.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.key}
                type="button"
                onClick={() => setTimeframe(tf.key)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  timeframe === tf.key
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
          <Button size="sm" variant="secondary" onClick={refetch} disabled={loading || refreshing}>
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={refetch} />}

      <DashboardKpiGrid overview={overview} loading={loading} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Phân bố danh mục dịch vụ
          </h2>
          <ServiceDistributionChart
            services={distribution}
            totalOrders={totalOrdersDistribution}
            isLoading={loading}
          />
        </div>
        <div className="lg:col-span-3">
          <PendingQueuesCard queues={overview?.pendingQueues} />
        </div>
        <div className="lg:col-span-4 p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Hoạt động gần đây
          </h2>
          <RecentActivityTimeline activities={activities} isLoading={loading} />
        </div>
      </div>
    </div>
  );
}

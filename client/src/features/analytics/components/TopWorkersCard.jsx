import React from 'react';
import { Star, Trophy } from 'lucide-react';

export default function TopWorkersCard({ workers = [] }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(Number(amount) || 0);
  };

  const getRankBadge = (rank) => {
    if (rank === 1) {
      return (
        <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-caption flex items-center justify-center shadow-xs">
          1
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="w-5 h-5 rounded-full bg-slate-300 text-text font-bold text-caption flex items-center justify-center">
          2
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="w-5 h-5 rounded-full bg-amber-700 text-white font-bold text-caption flex items-center justify-center">
          3
        </span>
      );
    }
    return (
      <span className="w-5 h-5 rounded-full bg-disabled-bg dark:bg-surface text-text-secondary font-mono text-caption flex items-center justify-center">
        {rank}
      </span>
    );
  };

  return (
    <div className="p-5 rounded-card bg-surface dark:bg-surface border border-border dark:border-border shadow-2xs space-y-4">
      <div className="flex items-center justify-between border-b border-border dark:border-border pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-warning">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-body font-bold text-text dark:text-white tracking-tight">
              Top Đối Tác Thợ Xuất Sắc
            </h3>
            <p className="text-caption text-text-secondary dark:text-text-secondary">
              Đánh giá cao & hoàn thành nhiều đơn nhất
            </p>
          </div>
        </div>

        <span className="text-caption font-bold text-warning uppercase tracking-wider">
          BXH THÁNG
        </span>
      </div>

      {/* Workers List */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-caption">
        {workers.map((worker, idx) => (
          <div
            key={worker.id || idx}
            className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5 hover:bg-slate-50/60 dark:hover:bg-surface -mx-2 px-2 rounded-control transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {getRankBadge(idx + 1)}

              <div className="relative">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-600 to-orange-600 flex items-center justify-center text-white font-bold text-caption uppercase shrink-0">
                  {worker.fullName ? worker.fullName.charAt(0) : 'W'}
                </div>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-white dark:border-slate-900 ${
                    worker.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
              </div>

              <div className="min-w-0">
                <div className="font-bold text-text dark:text-white truncate">
                  {worker.fullName}
                </div>
                <div className="text-[10.5px] text-text-muted dark:text-text-secondary truncate">
                  {worker.specialty}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0 space-y-0.5">
              <div className="flex items-center justify-end gap-1 text-warning font-bold text-caption">
                <Star className="w-3 h-3 fill-amber-500 text-warning" />
                <span>{Number(worker.ratingAvg).toFixed(1)}</span>
              </div>
              <div className="text-caption text-text-muted font-mono">
                <strong className="text-text dark:text-text">
                  {worker.totalJobs}
                </strong>{' '}
                đơn hoàn tất
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

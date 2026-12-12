import React from 'react';
import { PieChart, Zap, Snowflake, Droplets, Key, Sparkles, Wrench } from 'lucide-react';

export default function CategoryDistributionCard({ distribution = [] }) {
  const getIcon = (name = '') => {
    const text = name.toLowerCase();
    if (text.includes('điện') && !text.includes('lạnh')) return <Zap className="w-3.5 h-3.5 text-warning" />;
    if (text.includes('lạnh')) return <Snowflake className="w-3.5 h-3.5 text-sky-400" />;
    if (text.includes('nước') || text.includes('ống')) return <Droplets className="w-3.5 h-3.5 text-brand" />;
    if (text.includes('khóa')) return <Key className="w-3.5 h-3.5 text-yellow-500" />;
    if (text.includes('vệ sinh')) return <Sparkles className="w-3.5 h-3.5 text-emerald-400" />;
    return <Wrench className="w-3.5 h-3.5 text-indigo-400" />;
  };

  const topCategory = distribution[0]?.name || 'Điện dân dụng';

  return (
    <div className="p-5 rounded-card bg-surface dark:bg-surface border border-border dark:border-border shadow-2xs space-y-4">
      <div className="flex items-center justify-between border-b border-border dark:border-border pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-brand">
            <PieChart className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-body font-bold text-text dark:text-white tracking-tight">
              Phân Bổ Dịch Vụ
            </h3>
            <p className="text-caption text-text-secondary dark:text-text-secondary">
              Tỷ trọng doanh số theo danh mục
            </p>
          </div>
        </div>

        <span className="text-caption font-bold text-brand dark:text-blue-400 px-2 py-0.5 rounded-md bg-brand-tint dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/60">
          Top: {topCategory}
        </span>
      </div>

      {/* Segmented Combined Progress Bar */}
      <div className="h-3 rounded-full overflow-hidden flex bg-disabled-bg dark:bg-surface p-0.5">
        {distribution.map((item, idx) => (
          <div
            key={idx}
            style={{
              width: `${item.percentage}%`,
              backgroundColor: item.color || '#3b82f6',
            }}
            className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-500"
            title={`${item.name}: ${item.percentage}%`}
          />
        ))}
      </div>

      {/* Category Breakdown Rows */}
      <div className="space-y-2.5 pt-1 text-caption">
        {distribution.map((item, idx) => (
          <div key={idx} className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-text dark:text-text">
                {getIcon(item.name)}
                <span className="font-semibold truncate">{item.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-text-muted text-caption font-mono">
                  {item.orders} đơn
                </span>
                <span className="font-mono font-bold text-text dark:text-white min-w-[36px] text-right">
                  {item.percentage}%
                </span>
              </div>
            </div>

            {/* Individual bar */}
            <div className="w-full h-1.5 rounded-full bg-disabled-bg dark:bg-surface overflow-hidden">
              <div
                style={{
                  width: `${item.percentage}%`,
                  backgroundColor: item.color || '#3b82f6',
                }}
                className="h-full rounded-full transition-all duration-300"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

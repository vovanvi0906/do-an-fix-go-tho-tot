import React from 'react';
import { BarChart3, Layers, Users } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatCurrency';

function ProgressBarList({ title, icon: Icon, items = [], labelKey, valueKey, emptyText }) {
  const max = Math.max(1, ...items.map((i) => Number(i[valueKey] || 0)));

  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
        <Icon className="w-4 h-4 text-blue-500" />
        <span>{title}</span>
      </div>
      {!items.length ? (
        <p className="text-xs text-slate-400 py-4 text-center">{emptyText}</p>
      ) : (
        <div className="space-y-2.5">
          {items.slice(0, 6).map((item, idx) => {
            const val = Number(item[valueKey] || 0);
            const pct = Math.max(4, Math.round((val / max) * 100));
            return (
              <div key={item.id || item[labelKey] || idx} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {item[labelKey]} ({item.count || 0} đơn)
                  </span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0">
                    {formatCurrency(val)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function CommissionCharts({ analytics }) {
  const timeline = analytics?.timeline || [];
  const maxCom = Math.max(1, ...timeline.map((t) => Number(t.commission || 0)));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
          <BarChart3 className="w-4 h-4 text-emerald-500" />
          <span>Hoa hồng theo ngày</span>
        </div>
        {!timeline.length ? (
          <p className="text-xs text-slate-400 py-4 text-center">Chưa có bản ghi theo ngày.</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {timeline.slice(-10).map((t) => {
              const pct = Math.max(4, Math.round((Number(t.commission || 0) / maxCom) * 100));
              return (
                <div key={t.label} className="flex items-center gap-2 text-[11px]">
                  <span className="w-20 font-mono text-slate-500 shrink-0">{t.label}</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-24 text-right font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {formatCurrency(t.commission)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <ProgressBarList
        title="Hoa hồng theo danh mục"
        icon={Layers}
        items={analytics?.byCategory || []}
        labelKey="name"
        valueKey="commission"
        emptyText="Chưa có dữ liệu theo danh mục."
      />
      <ProgressBarList
        title="Top thợ đóng góp hoa hồng"
        icon={Users}
        items={analytics?.byWorker || []}
        labelKey="fullName"
        valueKey="commission"
        emptyText="Chưa có dữ liệu theo thợ."
      />
    </div>
  );
}

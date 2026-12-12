import React from 'react';
import { Layers, CheckCircle2, Tag, Wrench } from 'lucide-react';

interface CategoryStatsCardsProps {
  totalCount: number;
  activeCount: number;
  totalServices: number;
  totalTargets?: number;
}

export default function CategoryStatsCards({
  totalCount,
  activeCount,
  totalServices,
  totalTargets = 0,
}: CategoryStatsCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      <div className="p-4 rounded-control border border-border dark:border-border bg-surface dark:bg-[#0b0f19]/70 flex items-center justify-between">
        <div>
          <span className="text-caption font-semibold text-text-secondary dark:text-text-secondary block">
            Tổng số nhóm ngành
          </span>
          <span className="text-xl font-bold font-mono text-text dark:text-white mt-1 block">
            {totalCount}
          </span>
        </div>
        <div className="w-9 h-9 rounded-control bg-disabled-bg dark:bg-surface text-text-secondary dark:text-text flex items-center justify-center">
          <Layers className="w-4 h-4" />
        </div>
      </div>

      <div className="p-4 rounded-control border border-border dark:border-border bg-surface dark:bg-[#0b0f19]/70 flex items-center justify-between">
        <div>
          <span className="text-caption font-semibold text-text-secondary dark:text-text-secondary block">
            Đang hoạt động
          </span>
          <span className="text-xl font-bold font-mono text-success dark:text-emerald-400 mt-1 block">
            {activeCount}
          </span>
        </div>
        <div className="w-9 h-9 rounded-control bg-success-bg dark:bg-emerald-950/60 text-success dark:text-emerald-400 flex items-center justify-center">
          <CheckCircle2 className="w-4 h-4" />
        </div>
      </div>

      <div className="p-4 rounded-control border border-border dark:border-border bg-surface dark:bg-[#0b0f19]/70 flex items-center justify-between">
        <div>
          <span className="text-caption font-semibold text-text-secondary dark:text-text-secondary block">
            Nhóm đối tượng thiết bị
          </span>
          <span className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400 mt-1 block">
            {totalTargets}
          </span>
        </div>
        <div className="w-9 h-9 rounded-control bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
          <Wrench className="w-4 h-4" />
        </div>
      </div>

      <div className="p-4 rounded-control border border-border dark:border-border bg-surface dark:bg-[#0b0f19]/70 flex items-center justify-between">
        <div>
          <span className="text-caption font-semibold text-text-secondary dark:text-text-secondary block">
            Tổng dịch vụ trực thuộc
          </span>
          <span className="text-xl font-bold font-mono text-brand dark:text-blue-400 mt-1 block">
            {totalServices}
          </span>
        </div>
        <div className="w-9 h-9 rounded-control bg-brand-tint dark:bg-blue-950/60 text-brand dark:text-blue-400 flex items-center justify-center">
          <Tag className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { Layers, Box, Wrench, CheckCircle2, RefreshCw, Plus } from 'lucide-react';

interface HierarchyHeaderProps {
  categoryCount: number;
  targetCount: number;
  serviceCount: number;
  activeCount: number;
  onRefresh: () => void;
  onAddCategory: () => void;
  onAddTarget: () => void;
  onAddService: () => void;
  refreshing?: boolean;
}

export const HierarchyHeader: React.FC<HierarchyHeaderProps> = ({
  categoryCount,
  targetCount,
  serviceCount,
  activeCount,
  onRefresh,
  onAddCategory,
  onAddTarget,
  onAddService,
  refreshing = false,
}) => {
  return (
    <div className="space-y-4">
      {/* Title & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-border dark:border-border">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-text dark:text-white">
              Quản Lý Danh Mục - Đối Tượng - Dịch Vụ
            </h1>
            <span className="px-2 py-0.5 rounded-md text-caption font-mono font-bold bg-blue-500/10 text-brand dark:text-blue-400 border border-blue-500/25">
              HIERARCHY MANAGER
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-caption font-semibold bg-emerald-500/10 text-success dark:text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Realtime
            </span>
          </div>
          <p className="text-caption text-text-secondary dark:text-text-secondary mt-0.5">
            Quản lý cấu trúc phân cấp dịch vụ theo Danh mục → Đối tượng → Dịch vụ, đảm bảo tổ chức khoa học và dễ dàng mở rộng.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-1.5 rounded-control bg-disabled-bg dark:bg-surface hover:bg-slate-200 dark:hover:bg-slate-700 text-text dark:text-text text-caption font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-brand" : ''}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={onAddCategory}
            className="px-3 py-1.5 rounded-control bg-brand hover:bg-blue-500 text-white text-caption font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Thêm Danh Mục</span>
          </button>

          <button
            type="button"
            onClick={onAddTarget}
            className="px-3 py-1.5 rounded-control bg-indigo-600 hover:bg-indigo-500 text-white text-caption font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Thêm Đối Tượng</span>
          </button>

          <button
            type="button"
            onClick={onAddService}
            className="px-3 py-1.5 rounded-control bg-emerald-600 hover:bg-emerald-500 text-white text-caption font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Thêm Dịch Vụ</span>
          </button>
        </div>
      </div>

      {/* 4 Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-control border border-border dark:border-border bg-surface dark:bg-[#0b0f19]/70 flex items-center justify-between">
          <div>
            <span className="text-caption font-semibold text-text-secondary dark:text-text-secondary block">Tổng danh mục</span>
            <span className="text-lg font-bold font-mono text-text dark:text-white mt-0.5 block">{categoryCount}</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-brand-tint dark:bg-blue-950/60 text-brand flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-control border border-border dark:border-border bg-surface dark:bg-[#0b0f19]/70 flex items-center justify-between">
          <div>
            <span className="text-caption font-semibold text-text-secondary dark:text-text-secondary block">Tổng đối tượng</span>
            <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 mt-0.5 block">{targetCount}</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
            <Box className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-control border border-border dark:border-border bg-surface dark:bg-[#0b0f19]/70 flex items-center justify-between">
          <div>
            <span className="text-caption font-semibold text-text-secondary dark:text-text-secondary block">Tổng dịch vụ</span>
            <span className="text-lg font-bold font-mono text-success dark:text-emerald-400 mt-0.5 block">{serviceCount}</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-success-bg dark:bg-emerald-950/60 text-success flex items-center justify-center">
            <Wrench className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-control border border-border dark:border-border bg-surface dark:bg-[#0b0f19]/70 flex items-center justify-between">
          <div>
            <span className="text-caption font-semibold text-text-secondary dark:text-text-secondary block">Đang hoạt động</span>
            <span className="text-lg font-bold font-mono text-teal-600 dark:text-teal-400 mt-0.5 block">{activeCount}</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HierarchyHeader;


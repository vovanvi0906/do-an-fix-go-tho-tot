import React from 'react';
import { Search, X } from 'lucide-react';
import type { CategoryStatusFilter } from '../hooks/useCategories';

interface CategoryToolbarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  statusFilter: CategoryStatusFilter;
  setStatusFilter: (filter: CategoryStatusFilter) => void;
  totalCount: number;
  activeCount: number;
  inactiveCount: number;
  onSearchSubmit: (e?: React.FormEvent) => void;
  onClearSearch: () => void;
}

export default function CategoryToolbar({
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  totalCount,
  activeCount,
  inactiveCount,
  onSearchSubmit,
  onClearSearch,
}: CategoryToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-card bg-surface dark:bg-[#0b0f19]/70 border border-border dark:border-border">
      <form onSubmit={onSearchSubmit} className="relative w-full sm:w-80">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Tìm theo tên danh mục, slug, mô tả..."
          className="w-full pl-9 pr-8 py-2 rounded-control bg-canvas dark:bg-surface border border-border dark:border-border text-caption text-text dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 transition-colors"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={onClearSearch}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary dark:hover:text-text cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      <div className="flex items-center gap-1.5 p-1 rounded-control bg-disabled-bg dark:bg-surface border border-border dark:border-border self-stretch sm:self-auto">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            statusFilter === 'all'
              ? "bg-surface dark:bg-surface text-text dark:text-white shadow-2xs"
              : "text-text-secondary dark:text-text-secondary hover:text-text dark:hover:text-white"
          }`}
        >
          Tất cả ({totalCount})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('active')}
          className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            statusFilter === 'active'
              ? "bg-surface dark:bg-surface text-success dark:text-emerald-400 shadow-2xs"
              : "text-text-secondary dark:text-text-secondary hover:text-text dark:hover:text-white"
          }`}
        >
          Đang hoạt động ({activeCount})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('inactive')}
          className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            statusFilter === 'inactive'
              ? "bg-surface dark:bg-surface text-text dark:text-white shadow-2xs"
              : "text-text-secondary dark:text-text-secondary hover:text-text dark:hover:text-white"
          }`}
        >
          Tạm ngưng ({inactiveCount})
        </button>
      </div>
    </div>
  );
}

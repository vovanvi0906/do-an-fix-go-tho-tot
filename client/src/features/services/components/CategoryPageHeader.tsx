import React from 'react';
import { motion } from 'framer-motion';
import { Layers, RefreshCw, Plus } from 'lucide-react';

interface CategoryPageHeaderProps {
  loading: boolean;
  onRefresh: () => void;
  onCreate: () => void;
}

export default function CategoryPageHeader({
  loading,
  onRefresh,
  onCreate,
}: CategoryPageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border dark:border-border shrink-0">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-control bg-brand-tint dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/60 text-brand dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs">
          <Layers className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-text dark:text-white">
              Quản Lý Danh Mục Ngành Nghề
            </h1>
            <span className="px-2 py-0.5 rounded-md text-caption font-mono font-bold bg-blue-500/10 text-brand dark:bg-blue-500/15 dark:text-blue-400 border border-blue-500/25">
              MASTER CATEGORIES
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-caption font-semibold bg-emerald-500/10 text-success dark:text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Realtime
            </span>
          </div>
          <p className="text-caption text-text-secondary dark:text-text-secondary mt-0.5">
            Thiết lập và phân loại các nhóm ngành nghề chính phục vụ cho khách hàng và đối tác thợ FixGo Pro
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="px-3 py-2 rounded-control bg-disabled-bg dark:bg-surface hover:bg-slate-200 dark:hover:bg-slate-700 text-text dark:text-text border border-border dark:border-border text-caption font-semibold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
          title="Làm mới danh sách danh mục"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-brand" : ''}`} />
          <span>Làm mới</span>
        </button>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onCreate}
          className="px-4 py-2 rounded-control bg-brand hover:bg-blue-500 text-white font-bold text-caption shadow-md shadow-blue-600/20 border border-blue-500/30 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Danh Mục</span>
        </motion.button>
      </div>
    </div>
  );
}

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function SupportPagination({ pagination, onPage }) {
  if (!pagination) return null;
  const { page, totalPages, total } = pagination;
  const btn = 'p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800';
  return (
    <div className="flex items-center justify-between text-caption text-text-secondary shrink-0">
      <span>Tổng {total} yêu cầu</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Trang trước" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="w-3.5 h-3.5" /></button>
        <span>Trang {page}/{totalPages}</span>
        <button type="button" aria-label="Trang sau" className={btn} disabled={page >= totalPages} onClick={() => onPage(page + 1)}><ChevronRight className="w-3.5 h-3.5" /></button>
      </div>
    </div>
  );
}

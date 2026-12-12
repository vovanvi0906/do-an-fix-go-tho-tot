import React from 'react';
import { Search, X, RotateCcw } from 'lucide-react';
import { SUPPORT_CATEGORY } from '../constants/supportConstants';

const field = 'px-2.5 py-1.5 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500';

export default function SupportFilters({ filters, update, search, setSearch, reset }) {
  return (
    <div className="p-2.5 rounded-control bg-slate-50/70 dark:bg-[#1e293b]/40 border border-border dark:border-border flex flex-wrap items-center gap-2 shrink-0">
      <div className="relative flex-1 min-w-[220px]">
        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
        <input id="support-search" aria-label="Tìm kiếm yêu cầu" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Mã yêu cầu, tiêu đề, tên/SĐT người gửi, mã đơn…" className={`${field} w-full pl-8 pr-7`} />
        {search && (
          <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <select aria-label="Loại vấn đề" value={filters.category} onChange={(e) => update({ category: e.target.value })} className={field}>
        <option value="ALL">Tất cả loại vấn đề</option>
        {Object.entries(SUPPORT_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <select aria-label="Người phụ trách" value={filters.assignee} onChange={(e) => update({ assignee: e.target.value })} className={field}>
        <option value="ALL">Mọi người phụ trách</option>
        <option value="ME">Của tôi</option>
        <option value="UNASSIGNED">Chưa phân công</option>
      </select>
      <label className="flex items-center gap-1 text-caption text-text-secondary">Từ
        <input type="date" aria-label="Từ ngày" value={filters.from} onChange={(e) => update({ from: e.target.value })} className={field} />
      </label>
      <label className="flex items-center gap-1 text-caption text-text-secondary">Đến
        <input type="date" aria-label="Đến ngày" value={filters.to} onChange={(e) => update({ to: e.target.value })} className={field} />
      </label>
      <select aria-label="Sắp xếp" value={`${filters.sortBy}:${filters.sortOrder}`} className={field}
        onChange={(e) => { const [sortBy, sortOrder] = e.target.value.split(':'); update({ sortBy, sortOrder }); }}>
        <option value="lastActivityAt:desc">Cập nhật mới nhất</option>
        <option value="createdAt:desc">Tạo mới nhất</option>
        <option value="createdAt:asc">Tạo cũ nhất</option>
      </select>
      <button type="button" onClick={reset} className="p-1.5 rounded-lg text-text-secondary hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer" title="Đặt lại bộ lọc">
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

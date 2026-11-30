import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { APPROVAL_LABEL, STATUS_TABS } from '../constants';
import { workerServiceRequestsService as api } from '../services/workerServiceRequests.service';

const field = 'px-2.5 py-1.5 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500';

// Status tabs carry backend counts (whole filtered dataset, not just the page).
export default function RequestToolbar({ filters, update, search, setSearch, stats }) {
  const [categories, setCategories] = useState([]);
  useEffect(() => { api.categories().then(setCategories).catch(() => setCategories([])); }, []);
  const total = stats ? Object.values(stats).reduce((a, b) => a + b, 0) : null;
  return (
    <div className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-[#1e293b]/40 border border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2 shrink-0">
      <div className="p-1 rounded-lg bg-slate-200/60 dark:bg-slate-800/80 flex text-xs">
        {STATUS_TABS.map((key) => (
          <button key={key} type="button" id={`svc-tab-${key.toLowerCase()}`} onClick={() => update({ status: key })} aria-pressed={filters.status === key}
            className={`px-3 py-1 rounded-md cursor-pointer whitespace-nowrap ${filters.status === key ? 'bg-blue-600 text-white font-semibold' : 'text-slate-600 dark:text-slate-300'}`}>
            {key === 'ALL' ? 'Tất cả' : APPROVAL_LABEL[key].label} ({stats ? (key === 'ALL' ? total : stats[key] ?? 0) : '•'})
          </button>
        ))}
      </div>
      <div className="relative flex-1 min-w-[220px]">
        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input aria-label="Tìm kiếm yêu cầu" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Tên dịch vụ, tên thợ, số điện thoại…" className={`${field} w-full pl-8`} />
      </div>
      <select aria-label="Danh mục" value={filters.categoryId} onChange={(e) => update({ categoryId: e.target.value })} className={field}>
        <option value="">Tất cả danh mục</option>
        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </div>
  );
}

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { adminMenuGroups } from '../../routers/menuConfig';

function findRouteMeta(pathname) {
  for (const group of adminMenuGroups) {
    const found = group.items.find((item) =>
      item.path === '/admin/dashboard'
        ? pathname === '/admin/dashboard'
        : pathname.startsWith(item.path)
    );
    if (found) return { groupLabel: group.title, pageTitle: found.title, item: found };
  }
  return { groupLabel: 'FixGo Manager', pageTitle: 'Bảng Điều Khiển', item: null };
}

export default function Breadcrumb() {
  const { pathname } = useLocation();
  const meta = findRouteMeta(pathname);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs truncate">
      <Link
        to="/admin/dashboard"
        className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
        title="Tổng Quan Hệ Thống"
      >
        <Home className="w-3.5 h-3.5" />
      </Link>
      <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
      <span className="hidden sm:inline text-slate-500 dark:text-slate-400 truncate">
        {meta.groupLabel}
      </span>
      <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
      <span className="font-bold text-slate-900 dark:text-white truncate">
        {meta.pageTitle}
      </span>
    </nav>
  );
}

import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Chưa có dữ liệu',
  description = 'Chưa phát sinh bản ghi phù hợp với bộ lọc hiện tại.',
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-900/30 p-8 text-center ${className}`}
    >
      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
        {title}
      </p>
      {description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

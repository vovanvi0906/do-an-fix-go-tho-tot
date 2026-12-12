import React from 'react';
import { AlertTriangle, CheckCircle2, Clock3, FileWarning, Inbox, Lock, MessageSquare } from 'lucide-react';

const CARDS = [
  { key: 'total', label: 'Tổng khiếu nại', icon: FileWarning, tone: 'text-slate-900 dark:text-white' },
  { key: 'OPEN', label: 'Mới tiếp nhận', icon: Inbox, tone: 'text-amber-600 dark:text-amber-400' },
  { key: 'IN_REVIEW', label: 'Đang xử lý', icon: Clock3, tone: 'text-blue-600 dark:text-blue-400' },
  { key: 'WAITING_RESPONSE', label: 'Chờ phản hồi', icon: MessageSquare, tone: 'text-indigo-600 dark:text-indigo-400' },
  { key: 'RESOLVED', label: 'Đã giải quyết', icon: CheckCircle2, tone: 'text-emerald-600 dark:text-emerald-400' },
  { key: 'CLOSED', label: 'Đã đóng', icon: Lock, tone: 'text-slate-500 dark:text-slate-400' },
  { key: 'OVERDUE', label: 'Quá hạn (>24h)', icon: AlertTriangle, tone: 'text-rose-600 dark:text-rose-400' },
];

export default function DisputeKpis({ summary, activeStage, onSelectStage }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
      {CARDS.map((card) => {
        const Icon = card.icon;
        const clickable = card.key !== 'total' && card.key !== 'OVERDUE';
        const isActive = clickable && activeStage === card.key;
        return (
          <button
            key={card.key}
            type="button"
            disabled={!clickable}
            onClick={() => clickable && onSelectStage(isActive ? 'ALL' : card.key)}
            className={`p-3 rounded-2xl border text-left transition-all ${
              isActive
                ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-400 dark:border-blue-700'
                : 'bg-white dark:bg-[#0f172a] border-slate-200/80 dark:border-slate-800'
            } ${clickable ? 'cursor-pointer hover:border-blue-300' : 'cursor-default'}`}
          >
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
              <span className="truncate">{card.label}</span>
              <Icon className="w-3.5 h-3.5 shrink-0" />
            </div>
            <p className={`text-xl font-bold font-mono mt-1.5 ${card.tone}`}>
              {summary?.[card.key] ?? 0}
            </p>
          </button>
        );
      })}
    </div>
  );
}

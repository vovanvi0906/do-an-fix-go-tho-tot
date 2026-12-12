import React from 'react';
import { Clock, Loader, CheckCircle2, Archive } from 'lucide-react';
import { SUPPORT_STATUS, STATUS_KEYS } from '../constants/supportConstants';

const ICONS = { OPEN: Clock, IN_PROGRESS: Loader, RESOLVED: CheckCircle2, CLOSED: Archive };

// Counts cover every ticket matching the non-status filters (computed server-side).
export default function SupportStatsCards({ stats, active, onSelect, loading }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
      {STATUS_KEYS.map((key) => {
        const Icon = ICONS[key];
        const selected = active === key;
        return (
          <button key={key} type="button" id={`support-stat-${key.toLowerCase()}`} onClick={() => onSelect(selected ? 'ALL' : key)}
            aria-pressed={selected}
            className={`text-left p-3 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
              selected ? 'border-blue-500/60 bg-blue-50/80 dark:bg-blue-500/10' : "border-border dark:border-border bg-surface dark:bg-[#111827]"}`}>
            <div className="flex items-center justify-between">
              <span className="text-caption font-medium text-text-secondary dark:text-text-secondary">{SUPPORT_STATUS[key].label}</span>
              <Icon className="w-4 h-4 text-text-muted" />
            </div>
            <div className="mt-1 text-2xl font-bold text-text dark:text-white tabular-nums">
              {loading && !stats ? '—' : (stats?.[key] ?? 0)}
            </div>
          </button>
        );
      })}
    </div>
  );
}

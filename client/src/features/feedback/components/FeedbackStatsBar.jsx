import React from 'react';
import { Inbox, Sparkles, Eye, CheckCircle2 } from 'lucide-react';

const ITEMS = [
  { key: 'ALL', label: 'Tất cả góp ý', statKey: 'TOTAL', icon: Inbox },
  { key: 'NEW', label: 'Mới nhận', statKey: 'NEW', icon: Sparkles },
  { key: 'READ', label: 'Đã đọc', statKey: 'READ', icon: Eye },
  { key: 'REPLIED', label: 'Đã phản hồi', statKey: 'REPLIED', icon: CheckCircle2 },
];

export default function FeedbackStatsBar({ stats, active, onSelect }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const selected = active === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
              selected
                ? 'border-blue-500/60 bg-blue-50/80 dark:bg-blue-500/10'
                : "border-border dark:border-border bg-surface dark:bg-[#111827]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-caption font-medium text-text-secondary dark:text-text-secondary">{item.label}</span>
              <Icon className="w-4 h-4 text-text-muted" />
            </div>
            <div className="mt-1 text-2xl font-bold text-text dark:text-white tabular-nums">
              {stats?.[item.statKey] ?? 0}
            </div>
          </button>
        );
      })}
    </div>
  );
}

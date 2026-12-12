import React from 'react';
import { FEEDBACK_CATEGORY_LABELS } from '../constants/feedbackConstants';

export default function FeedbackCategoryChips({ byCategory = {}, active, onSelect }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
      <span className="text-[11px] font-semibold text-slate-500 mr-1">Theo phân loại:</span>
      {Object.entries(FEEDBACK_CATEGORY_LABELS).map(([key, label]) => {
        const count = byCategory?.[key] ?? 0;
        const selected = active === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(selected ? 'ALL' : key)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
              selected
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white dark:bg-[#0f172a] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
            }`}
          >
            {label} <strong className="font-mono ml-0.5">({count})</strong>
          </button>
        );
      })}
    </div>
  );
}

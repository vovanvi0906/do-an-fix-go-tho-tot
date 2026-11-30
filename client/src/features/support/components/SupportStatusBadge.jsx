import React from 'react';
import { SUPPORT_STATUS } from '../constants/supportConstants';

export default function SupportStatusBadge({ status }) {
  const meta = SUPPORT_STATUS[status] || { label: status, cls: 'bg-slate-500/10 text-slate-500 border-slate-500/30' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${meta.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {meta.label}
    </span>
  );
}

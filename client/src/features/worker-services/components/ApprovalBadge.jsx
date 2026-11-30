import React from 'react';
import { APPROVAL_LABEL } from '../constants';

export default function ApprovalBadge({ status }) {
  const meta = APPROVAL_LABEL[status] || { label: status, cls: 'bg-slate-500/10 text-slate-500 border-slate-500/30' };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${meta.cls}`}>{meta.label}</span>;
}

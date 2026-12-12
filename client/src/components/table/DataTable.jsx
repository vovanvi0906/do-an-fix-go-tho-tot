import React from 'react';
import Loading from '../feedback/Loading';
import TableEmpty from './TableEmpty';

export default function DataTable({
  columns = [],
  rows = [],
  loading = false,
  rowKey = (r, idx) => r.id ?? idx,
  onRowClick,
  emptyTitle,
  emptyDescription,
  selectedId,
}) {
  if (loading && !rows.length) {
    return <Loading rows={6} />;
  }

  if (!loading && !rows.length) {
    return <TableEmpty title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="flex-1 min-h-0 overflow-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 text-[10.5px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`py-2.5 px-3.5 font-bold whitespace-nowrap ${col.headerClassName || ''}`}
              >
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {rows.map((row, idx) => {
            const key = rowKey(row, idx);
            const active = selectedId && row.id === selectedId;
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition-colors ${
                  onRowClick ? 'cursor-pointer' : ''
                } ${
                  active
                    ? 'bg-blue-50/70 dark:bg-blue-950/30'
                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                }`}
              >
                {columns.map((col) => (
                  <td key={col.key} className={`py-2.5 px-3.5 ${col.cellClassName || ''}`}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

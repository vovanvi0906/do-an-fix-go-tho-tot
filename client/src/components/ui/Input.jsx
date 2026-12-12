import React from 'react';

export default function Input({
  label,
  error,
  icon: Icon,
  className = '',
  id,
  ...props
}) {
  return (
    <div className="space-y-1">
      {label && (
        <label
          htmlFor={id}
          className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        )}
        <input
          id={id}
          className={`w-full py-2 ${Icon ? 'pl-8 pr-3' : 'px-3'} rounded-xl bg-white dark:bg-[#0f172a] border ${
            error
              ? 'border-rose-400 focus:border-rose-500'
              : 'border-slate-200 dark:border-slate-700/80 focus:border-blue-500'
          } text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 disabled:opacity-50 ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-[11px] text-rose-500">{error}</p>}
    </div>
  );
}

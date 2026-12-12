import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;
  const isErr = toast.type === 'error';

  return (
    <div
      role="status"
      className={`fixed top-16 right-4 z-50 max-w-sm flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-lg text-xs font-semibold ${
        isErr
          ? 'bg-rose-50 dark:bg-rose-950/90 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200'
          : 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-200'
      }`}
    >
      {isErr ? (
        <AlertCircle className="w-4 h-4 shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 shrink-0" />
      )}
      <span className="flex-1">{toast.message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo"
          className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

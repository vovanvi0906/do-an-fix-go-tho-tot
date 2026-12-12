import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from '../ui/Button';

export default function ErrorState({
  title = 'Không thể tải dữ liệu',
  message = 'Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại.',
  onRetry,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="text-xs space-y-0.5 min-w-0">
          <p className="font-semibold">{title}</p>
          {message && <p className="opacity-90 break-words">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw className="w-3.5 h-3.5" />
          Thử lại
        </Button>
      )}
    </div>
  );
}

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Xác nhận thao tác',
  message = 'Bạn có chắc chắn muốn thực hiện thao tác này?',
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  tone = 'danger',
  loading = false,
  children,
  confirmDisabled = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? undefined : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : tone === 'success' ? 'success' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            disabled={confirmDisabled}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            tone === 'danger'
              ? 'bg-rose-500/10 text-rose-500'
              : tone === 'success'
                ? 'bg-emerald-500/10 text-emerald-500'
                : 'bg-amber-500/10 text-amber-500'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
        </div>
        <div className="space-y-3 flex-1 min-w-0">
          <p className="leading-relaxed">{message}</p>
          {children}
        </div>
      </div>
    </Modal>
  );
}

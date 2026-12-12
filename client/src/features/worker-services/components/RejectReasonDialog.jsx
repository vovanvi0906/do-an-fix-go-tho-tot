import React, { useState } from 'react';
import { REASON_MAX, REASON_MIN } from '../constants';

export default function RejectReasonDialog({ row, busy, onCancel, onConfirm }) {
  const [reason, setReason] = useState('');
  if (!row) return null;
  const valid = reason.trim().length >= REASON_MIN;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="svc-reject-title" className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-control bg-surface dark:bg-surface p-4 space-y-3 border border-border dark:border-border">
        <h2 id="svc-reject-title" className="text-body font-bold text-text dark:text-white">Từ chối “{row.serviceName}”</h2>
        <p className="text-caption text-text-secondary">Người thợ sẽ thấy lý do này và có thể đăng ký lại.</p>
        <label htmlFor="svc-reject-reason" className="text-caption font-semibold text-text-secondary dark:text-text">Lý do từ chối *</label>
        <textarea id="svc-reject-reason" rows={4} maxLength={REASON_MAX} value={reason} onChange={(e) => setReason(e.target.value)}
          className="w-full p-2 text-caption rounded-lg border border-border dark:border-border bg-surface dark:bg-[#0b1220] text-text dark:text-text" />
        <p className="text-caption text-text-muted">Tối thiểu {REASON_MIN} ký tự.</p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded-lg text-caption bg-disabled-bg dark:bg-surface cursor-pointer">Hủy</button>
          <button type="button" disabled={!valid || busy} onClick={() => onConfirm(reason.trim())}
            className="px-3 py-1.5 rounded-lg text-caption font-semibold bg-rose-600 text-white disabled:opacity-50 cursor-pointer">Xác nhận từ chối</button>
        </div>
      </div>
    </div>
  );
}

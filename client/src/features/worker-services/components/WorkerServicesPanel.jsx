import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import Skeleton from '../../../components/ui/Skeleton';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { AUDIT_LABEL, DISPLAY_LABEL } from '../constants';
import { workerServiceRequestsService as api, errorMessage } from '../services/workerServiceRequests.service';

// Decision context: partner profile, every registered service (incl. active ones) and the review trail.
export default function WorkerServicesPanel({ workerId, refreshKey, onClose }) {
  const [state, setState] = useState({ data: null, error: '' });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, error: '' }));
    api.workerDetail(workerId).then((data) => live && setState({ data, error: '' })).catch((e) => live && setState({ data: null, error: errorMessage(e) }));
    return () => { live = false; };
  }, [workerId, refreshKey]);
  const d = state.data;
  return (
    <aside id="svc-worker-panel" aria-label="Hồ sơ dịch vụ của thợ" className="w-full lg:w-[380px] shrink-0 h-full overflow-auto rounded-control border border-border dark:border-border bg-surface dark:bg-surface p-4 space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-body font-bold text-text dark:text-white">{d?.worker.fullName || 'Hồ sơ đối tác'}</h2>
          {d && <p className="text-caption text-text-secondary">{d.worker.user?.phone || d.worker.user?.email || ''} · Hồ sơ {d.worker.approvalStatus} · {d.worker.experienceYears ?? '—'} năm KN</p>}
        </div>
        <button type="button" aria-label="Đóng" onClick={onClose} className="p-1 rounded-lg hover:bg-disabled-bg dark:hover:bg-surface cursor-pointer"><X className="w-4 h-4" /></button>
      </div>
      {state.error && <p className="text-caption text-danger">{state.error}</p>}
      {!d && !state.error ? <Skeleton className="h-32 w-full" /> : d && (
        <>
          <section className="space-y-1.5">
            <h3 className="text-caption font-bold uppercase tracking-wide text-text-secondary">Dịch vụ ({d.services.length}) · {d.summary.ACTIVE} đang hoạt động</h3>
            {d.services.map((s) => (
              <div key={s.id} className="flex justify-between gap-2 text-caption py-1 border-b border-border dark:border-border">
                <span className="text-text dark:text-text">{s.serviceName}</span>
                <span className="text-text-secondary whitespace-nowrap">{DISPLAY_LABEL[s.status]}</span>
              </div>
            ))}
          </section>
          <section className="space-y-1.5">
            <h3 className="text-caption font-bold uppercase tracking-wide text-text-secondary">Lịch sử xét duyệt</h3>
            {!d.history.length && <p className="text-caption text-text-muted">Chưa có lịch sử.</p>}
            <ol className="space-y-1.5 border-l border-border dark:border-border pl-3">
              {d.history.map((h) => (
                <li key={h.id} className="text-caption text-text-secondary dark:text-text">
                  <span className="font-semibold">{AUDIT_LABEL[h.action] || h.action}</span> · {h.serviceName || '—'} · {h.actor?.name || 'Hệ thống'}
                  <div className="text-text-muted">{formatVietnameseDateTime(h.createdAt)}</div>
                  {h.note && <div className="italic text-text-secondary">“{h.note}”</div>}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </aside>
  );
}

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BadgeCheck, AlertCircle, CheckCircle2, Inbox, RefreshCw } from 'lucide-react';
import { useServiceRequestList } from '../hooks/useServiceRequestList';
import { useReviewActions } from '../hooks/useReviewActions';
import RequestToolbar from '../components/RequestToolbar';
import RequestTable from '../components/RequestTable';
import RejectReasonDialog from '../components/RejectReasonDialog';
import WorkerServicesPanel from '../components/WorkerServicesPanel';
import SupportPagination from '../../support/components/SupportPagination';

// SVC-16: per-service review for APPROVED partners. Never changes the profile approval status.
export default function WorkerServiceRequestsPage() {
  const [params, setParams] = useSearchParams();
  const scopedWorkerId = params.get('workerId') || '';
  const list = useServiceRequestList(scopedWorkerId);
  const [checked, setChecked] = useState([]);
  const [rejecting, setRejecting] = useState(null);
  const [workerId, setWorkerId] = useState(scopedWorkerId || null);
  const [refreshKey, setRefreshKey] = useState(0);
  const review = useReviewActions(() => { setChecked([]); list.reload(); setRefreshKey((k) => k + 1); });
  useEffect(() => { setChecked([]); setWorkerId(scopedWorkerId || null); }, [scopedWorkerId]);
  const empty = !list.loading && !list.error && !list.data.length;
  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden" id="svc-requests-page">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-border dark:border-border shrink-0">
        <div>
          <h1 className="flex items-center gap-2 text-lg sm:text-xl font-bold text-text dark:text-white"><BadgeCheck className="w-5 h-5 text-brand" /> Duyệt dịch vụ thợ</h1>
          <p className="text-caption text-text-secondary dark:text-text-secondary mt-0.5">Xét duyệt từng dịch vụ đối tác đăng ký thêm sau khi hồ sơ đã được duyệt</p>
        </div>
        <div className="flex items-center gap-2">
        <button type="button" onClick={list.reload} disabled={list.loading} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border dark:border-border text-caption font-semibold text-text dark:text-text disabled:opacity-50 cursor-pointer"><RefreshCw className="w-3.5 h-3.5" />Làm mới</button>
        {checked.length > 0 && (
          <button type="button" id="svc-bulk-approve" disabled={Boolean(review.busyId)} onClick={() => review.bulkApprove(checked)}
            className="px-3 py-1.5 rounded-lg text-caption font-semibold bg-emerald-600 text-white disabled:opacity-50 cursor-pointer">Duyệt {checked.length} yêu cầu</button>
        )}
        </div>
      </div>
      {review.notice && (
        <div role="alert" className={`flex items-center gap-2 p-2.5 rounded-lg text-xs shrink-0 ${review.notice.type === 'error' ? "bg-rose-500/10 text-danger dark:text-rose-300" : "bg-emerald-500/10 text-success dark:text-emerald-300"}`}>
          {review.notice.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}{review.notice.message}
        </div>
      )}
      {scopedWorkerId && <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-brand-tint dark:bg-blue-500/10 text-brand dark:text-blue-300 text-caption">
        <span>Đang xem yêu cầu của thợ đã chọn</span>
        <button type="button" onClick={() => setParams({})} className="font-semibold underline cursor-pointer">Xem tất cả thợ</button>
      </div>}
      <RequestToolbar filters={list.filters} update={(p) => { setChecked([]); list.update(p); }} search={list.search} setSearch={list.setSearch} stats={list.stats} />
      {list.error && <div role="alert" className="p-3 rounded-control bg-rose-500/10 text-danger text-caption shrink-0">{list.error} <button type="button" onClick={list.reload} className="underline cursor-pointer">Thử lại</button></div>}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2">
          {empty ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 rounded-control border border-dashed border-border dark:border-border p-8">
              <Inbox className="w-8 h-8 text-text-muted" /><p className="text-body font-semibold text-text dark:text-text">Không có yêu cầu phù hợp</p>
            </div>
          ) : (
            <RequestTable rows={list.data} loading={list.loading} checked={checked} onCheck={setChecked} busyId={review.busyId}
              onApprove={review.approve} onReject={setRejecting} onOpenWorker={setWorkerId} selectedWorkerId={workerId} />
          )}
          <SupportPagination pagination={list.pagination} onPage={(page) => list.update({ page })} />
        </div>
        {workerId && <WorkerServicesPanel workerId={workerId} refreshKey={refreshKey} onClose={() => setWorkerId(null)} />}
      </div>
      <RejectReasonDialog key={rejecting?.id} row={rejecting} busy={Boolean(review.busyId)} onCancel={() => setRejecting(null)}
        onConfirm={async (reason) => { if (await review.reject(rejecting, reason)) setRejecting(null); }} />
    </div>
  );
}

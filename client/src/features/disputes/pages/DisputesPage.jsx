import React from 'react';
import ErrorState from '../../../components/feedback/ErrorState';
import ToastBanner from '../../../components/feedback/ToastBanner';
import useDisputes from '../hooks/useDisputes';
import DisputeKpis from '../components/DisputeKpis';
import UnlinkedDisputeOrders from '../components/UnlinkedDisputeOrders';
import DisputeFilters from '../components/DisputeFilters';
import DisputeTable from '../components/DisputeTable';
import DisputeDetailModal from '../components/DisputeDetailModal';

export default function DisputesPage() {
  const {
    filters,
    summary,
    rows,
    unlinkedOrders,
    assignees,
    pagination,
    selectedDetail,
    setSelectedDetail,
    loading,
    mutating,
    error,
    toast,
    setToast,
    updateFilter,
    refresh,
    openDetail,
    createFromOrder,
    runWorkflowUpdate,
    sendReply,
  } = useDisputes();

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <div>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          Khiếu nại &amp; Tranh chấp đơn hàng
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tiếp nhận, phân công, đối chiếu bằng chứng đơn hàng/thanh toán và điều phối giải quyết theo workflow Admin.
        </p>
      </div>

      {error && <ErrorState message={error} onRetry={refresh} />}

      <DisputeKpis
        summary={summary}
        activeStage={filters.stage}
        onSelectStage={(stage) => updateFilter({ stage })}
      />
      <UnlinkedDisputeOrders
        orders={unlinkedOrders}
        mutating={mutating}
        onCreateFromOrder={createFromOrder}
      />
      <DisputeFilters
        filters={filters}
        assignees={assignees}
        loading={loading}
        onChange={updateFilter}
        onRefresh={refresh}
      />
      <DisputeTable
        rows={rows}
        pagination={pagination}
        loading={loading}
        onPageChange={(page) => updateFilter({ page })}
        onSelectRow={(row) => openDetail(row.id)}
      />
      <DisputeDetailModal
        detail={selectedDetail}
        assignees={assignees}
        mutating={mutating}
        onClose={() => setSelectedDetail(null)}
        onUpdateWorkflow={runWorkflowUpdate}
        onSendReply={sendReply}
      />
    </div>
  );
}

import React, { useState } from 'react';
import ErrorState from '../../../components/feedback/ErrorState';
import ToastBanner from '../../../components/feedback/ToastBanner';
import useCommissions from '../hooks/useCommissions';
import CommissionKpis from '../components/CommissionKpis';
import CommissionPolicyBanner from '../components/CommissionPolicyBanner';
import CommissionFilters from '../components/CommissionFilters';
import CommissionCharts from '../components/CommissionCharts';
import CommissionTable from '../components/CommissionTable';
import CommissionDetailModal from '../components/CommissionDetailModal';
import CommissionPolicyModal from '../components/CommissionPolicyModal';

export default function CommissionsPage() {
  const {
    filters,
    summary,
    rows,
    pagination,
    analytics,
    categories,
    loading,
    exporting,
    error,
    toast,
    setToast,
    updateFilter,
    refresh,
    handleExportCsv,
  } = useCommissions();
  const [selectedRow, setSelectedRow] = useState(null);
  const [editingPolicy, setEditingPolicy] = useState(false);

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            Hoa hồng &amp; Chiết khấu nền tảng
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Theo dõi GMV, hoa hồng dự kiến, hoa hồng đã ghi nhận từ CommissionRecord và khấu trừ ví ký quỹ.
          </p>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={refresh} />}
      <CommissionPolicyBanner policy={summary?.policy} onEdit={() => setEditingPolicy(true)} />
      <CommissionKpis summary={summary} />
      <CommissionFilters
        filters={filters}
        categories={categories}
        loading={loading}
        exporting={exporting}
        onChange={updateFilter}
        onRefresh={refresh}
        onExportCsv={handleExportCsv}
      />
      <CommissionCharts analytics={analytics} />
      <CommissionTable
        rows={rows}
        pagination={pagination}
        loading={loading}
        onPageChange={(page) => updateFilter({ page })}
        onSelectRow={setSelectedRow}
      />
      <CommissionDetailModal row={selectedRow} onClose={() => setSelectedRow(null)} />
      {editingPolicy && summary?.policy && <CommissionPolicyModal policy={summary.policy}
        onClose={() => setEditingPolicy(false)}
        onSaved={() => {
          setEditingPolicy(false);
          setToast({ type: 'success', message: 'Đã lưu tỷ lệ hoa hồng. Tỷ lệ mới áp dụng cho các đơn được tạo sau thời điểm này.' });
          void refresh();
        }} />}
    </div>
  );
}

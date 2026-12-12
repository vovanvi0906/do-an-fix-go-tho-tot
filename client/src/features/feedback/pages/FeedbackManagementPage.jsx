import React from 'react';
import { MessageSquarePlus, RefreshCw, Search, AlertCircle, Inbox } from 'lucide-react';
import { FEEDBACK_CATEGORY_LABELS } from '../constants/feedbackConstants';
import { useAdminFeedback } from '../hooks/useAdminFeedback';
import FeedbackStatsBar from '../components/FeedbackStatsBar';
import FeedbackCategoryChips from '../components/FeedbackCategoryChips';
import FeedbackTable from '../components/FeedbackTable';
import FeedbackDetailPanel from '../components/FeedbackDetailPanel';
import Pagination from '../../../components/ui/Pagination';
import ToastBanner from '../../../components/feedback/ToastBanner';

const fieldCls = 'px-2.5 py-1.5 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700/80 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500';

export default function FeedbackManagementPage() {
  const {
    rows, stats, pagination, filters, loading, error, toast, setToast, selected, setSelected,
    loadingDetail, replying, load, updateFilters, openFeedback, markAsRead, submitReply,
  } = useAdminFeedback();

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden" id="feedback-management-page">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800/80 shrink-0">
        <div>
          <h1 className="flex items-center gap-2 text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            <MessageSquarePlus className="w-5 h-5 text-blue-600" /> Quản Lý Góp Ý
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tiếp nhận, đọc và phản hồi góp ý, ý tưởng, báo lỗi từ khách hàng
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      <FeedbackStatsBar stats={stats} active={filters.status} onSelect={(status) => updateFilters({ status })} />
      <FeedbackCategoryChips byCategory={stats.byCategory} active={filters.category} onSelect={(category) => updateFilters({ category })} />

      <div className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-[#1e293b]/40 border border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-2 shrink-0">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={filters.search}
            onChange={(e) => updateFilters({ search: e.target.value })}
            placeholder="Tìm mã góp ý, tiêu đề, tên/SĐT người gửi..."
            className={`${fieldCls} w-full pl-8`}
          />
        </div>
        <select
          aria-label="Phân loại góp ý"
          value={filters.category}
          onChange={(e) => updateFilters({ category: e.target.value })}
          className={fieldCls}
        >
          <option value="ALL">Tất cả phân loại</option>
          {Object.entries(FEEDBACK_CATEGORY_LABELS).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
        <input
          type="date"
          aria-label="Từ ngày"
          value={filters.dateFrom}
          onChange={(e) => updateFilters({ dateFrom: e.target.value })}
          className={fieldCls}
        />
        <input
          type="date"
          aria-label="Đến ngày"
          value={filters.dateTo}
          onChange={(e) => updateFilters({ dateTo: e.target.value })}
          className={fieldCls}
        />
      </div>

      {error ? (
        <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs shrink-0">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      ) : null}

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col rounded-xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden bg-white dark:bg-[#0f172a]">
          {!loading && !rows.length ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 p-8 text-center">
              <Inbox className="w-8 h-8 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Chưa có góp ý nào</p>
              <p className="text-xs text-slate-500">Khi người dùng gửi góp ý từ app, dữ liệu thật sẽ hiển thị tại đây.</p>
            </div>
          ) : (
            <FeedbackTable rows={rows} loading={loading} selectedId={selected?.id} onSelect={openFeedback} />
          )}
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            currentCount={rows.length}
            loading={loading}
            label="góp ý"
            onPageChange={(page) => updateFilters({ page })}
          />
        </div>
        {(selected || loadingDetail) ? (
          <FeedbackDetailPanel
            item={selected}
            loading={loadingDetail}
            replying={replying}
            onClose={() => setSelected(null)}
            onMarkRead={markAsRead}
            onReply={submitReply}
          />
        ) : null}
      </div>
    </div>
  );
}

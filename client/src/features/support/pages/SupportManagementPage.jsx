import React, { useEffect, useState } from 'react';
import { RefreshCw, LifeBuoy, AlertCircle, Inbox } from 'lucide-react';
import { useSupportTicketList } from '../hooks/useSupportTicketList';
import { adminSupportService } from '../services/adminSupport.service';
import SupportStatsCards from '../components/SupportStatsCards';
import SupportFilters from '../components/SupportFilters';
import SupportTicketTable from '../components/SupportTicketTable';
import SupportPagination from '../components/SupportPagination';
import TicketDetailPanel from '../components/TicketDetailPanel';

// HELP-16: Admin support desk. Route guarded by ProtectedRoute(ADMIN) and by the backend RolesGuard.
export default function SupportManagementPage() {
  const list = useSupportTicketList();
  const [selectedId, setSelectedId] = useState(null);
  const [assignees, setAssignees] = useState([]);
  useEffect(() => {
    adminSupportService.assignees().then((r) => setAssignees(r.data || [])).catch(() => setAssignees([]));
  }, []);
  const empty = !list.loading && !list.error && !list.data.length;

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden" id="support-management-page">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800/80 shrink-0">
        <div>
          <h1 className="flex items-center gap-2 text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            <LifeBuoy className="w-5 h-5 text-blue-600" /> Quản Lý Hỗ Trợ
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Tiếp nhận, phản hồi và xử lý yêu cầu hỗ trợ từ đối tác thợ và khách hàng</p>
        </div>
        <button type="button" onClick={list.reload} disabled={list.loading} title="Làm mới"
          className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
          <RefreshCw className={`w-3.5 h-3.5 ${list.loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>
      <SupportStatsCards stats={list.stats} active={list.filters.status} loading={list.loading} onSelect={(status) => list.update({ status })} />
      <SupportFilters filters={list.filters} update={list.update} search={list.search} setSearch={list.setSearch} reset={list.reset} />
      {list.error && (
        <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs shrink-0">
          <AlertCircle className="w-4 h-4" /> {list.error}
          <button type="button" onClick={list.reload} className="ml-auto font-semibold underline cursor-pointer">Thử lại</button>
        </div>
      )}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2">
          {empty ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
              <Inbox className="w-8 h-8 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Không có yêu cầu phù hợp</p>
              <p className="text-xs text-slate-500">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.</p>
            </div>
          ) : <SupportTicketTable rows={list.data} loading={list.loading} selectedId={selectedId} onSelect={setSelectedId} />}
          <SupportPagination pagination={list.pagination} onPage={(page) => list.update({ page })} />
        </div>
        {selectedId && (
          <TicketDetailPanel ticketId={selectedId} assignees={assignees} onClose={() => setSelectedId(null)} onChanged={list.reload} />
        )}
      </div>
    </div>
  );
}

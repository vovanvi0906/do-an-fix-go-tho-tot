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
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-border dark:border-border shrink-0">
        <div>
          <h1 className="flex items-center gap-2 text-lg sm:text-xl font-bold tracking-tight text-text dark:text-white">
            <LifeBuoy className="w-5 h-5 text-brand" /> Quản Lý Hỗ Trợ
          </h1>
          <p className="text-caption text-text-secondary dark:text-text-secondary mt-0.5">Tiếp nhận, phản hồi và xử lý yêu cầu hỗ trợ từ đối tác thợ và khách hàng</p>
        </div>
        <button type="button" onClick={list.reload} disabled={list.loading} title="Làm mới"
          className="px-2.5 py-1.5 rounded-lg bg-disabled-bg dark:bg-surface border border-border dark:border-border text-caption font-semibold text-text-secondary dark:text-text flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
          <RefreshCw className={`w-3.5 h-3.5 ${list.loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>
      <SupportStatsCards stats={list.stats} active={list.filters.status} loading={list.loading} onSelect={(status) => list.update({ status })} />
      <SupportFilters filters={list.filters} update={list.update} search={list.search} setSearch={list.setSearch} reset={list.reset} />
      {list.error && (
        <div role="alert" className="flex items-center gap-2 p-3 rounded-control bg-rose-500/10 text-danger dark:text-rose-300 text-caption shrink-0">
          <AlertCircle className="w-4 h-4" /> {list.error}
          <button type="button" onClick={list.reload} className="ml-auto font-semibold underline cursor-pointer">Thử lại</button>
        </div>
      )}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2">
          {empty ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 rounded-control border border-dashed border-border dark:border-border p-8 text-center">
              <Inbox className="w-8 h-8 text-text-muted" />
              <p className="text-body font-semibold text-text dark:text-text">Không có yêu cầu phù hợp</p>
              <p className="text-caption text-text-secondary">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.</p>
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

import { useCallback, useEffect, useState } from 'react';
import adminDisputesService from '../services/adminDisputes.service';

const DEFAULT_FILTERS = { stage: 'ALL', priority: 'ALL', disputeType: 'ALL', assignedAdminId: 'ALL', search: '', dateFrom: '', dateTo: '', page: 1, limit: 12 };

export default function useDisputes() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [state, setState] = useState({ summary: null, rows: [], unlinkedOrders: [], assignees: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 1 } });
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const loadList = useCallback(async (f = filters) => {
    setLoading(true); setError(null);
    try {
      const [summary, listRes] = await Promise.all([adminDisputesService.getSummary(), adminDisputesService.getList(f)]);
      setState({
        summary: summary || null, rows: listRes?.data || [], unlinkedOrders: listRes?.unlinkedOrders || [],
        assignees: listRes?.assignees || [], pagination: listRes?.pagination || { page: f.page, limit: f.limit, total: 0, totalPages: 1 },
      });
    } catch (err) { setError(err?.response?.data?.message || err?.message || 'Không thể tải danh sách khiếu nại.'); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { loadList(filters); }, [filters, loadList]);

  const openDetail = useCallback(async (id) => {
    try { setSelectedDetail(await adminDisputesService.getDetail(id)); }
    catch (err) { setToast({ type: 'error', message: err?.response?.data?.message || 'Không tải được chi tiết.' }); }
  }, []);

  const createFromOrder = useCallback(async (orderId) => {
    setMutating(true);
    try {
      setSelectedDetail(await adminDisputesService.createFromOrder(orderId));
      setToast({ type: 'success', message: 'Đã lập hồ sơ tranh chấp từ đơn hàng.' });
      await loadList(filters);
    } catch (err) { setToast({ type: 'error', message: err?.response?.data?.message || 'Tạo hồ sơ thất bại.' }); }
    finally { setMutating(false); }
  }, [filters, loadList]);

  const runWorkflowUpdate = useCallback(async (id, payload, msg = 'Đã cập nhật hồ sơ tranh chấp.') => {
    setMutating(true);
    try {
      setSelectedDetail(await adminDisputesService.updateWorkflow(id, payload));
      setToast({ type: 'success', message: msg });
      await loadList(filters);
      return true;
    } catch (err) { setToast({ type: 'error', message: err?.response?.data?.message || 'Cập nhật thất bại.' }); return false; }
    finally { setMutating(false); }
  }, [filters, loadList]);

  const sendReply = useCallback(async (id, message) => {
    setMutating(true);
    try {
      setSelectedDetail(await adminDisputesService.addMessage(id, message));
      setToast({ type: 'success', message: 'Đã gửi phản hồi.' });
      await loadList(filters);
      return true;
    } catch (err) { setToast({ type: 'error', message: err?.response?.data?.message || 'Gửi phản hồi thất bại.' }); return false; }
    finally { setMutating(false); }
  }, [filters, loadList]);

  const updateFilter = useCallback((patch) => setFilters((p) => ({ ...p, ...patch, page: patch.page ?? 1 })), []);

  return {
    filters, ...state, selectedDetail, setSelectedDetail, loading, mutating, error, toast, setToast,
    updateFilter, refresh: () => loadList(filters), openDetail, createFromOrder, runWorkflowUpdate, sendReply,
  };
}

import { useCallback, useEffect, useState } from 'react';
import { adminFeedbackService } from '../services/adminFeedback.service';

export function useAdminFeedback() {
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState({ NEW: 0, READ: 0, REPLIED: 0, TOTAL: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ status: 'ALL', category: 'ALL', search: '', dateFrom: '', dateTo: '', page: 1 });
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [replying, setReplying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFeedbackService.list(filters);
      setRows(res.data || []);
      if (res.stats) setStats(res.stats);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải danh sách góp ý.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateFilters = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
  }, []);

  const openFeedback = useCallback(async (id) => {
    setLoadingDetail(true);
    try {
      const res = await adminFeedbackService.detail(id);
      const item = res?.data || res;
      setSelected(item);
      setRows((prev) => prev.map((r) => (r.id === item.id ? item : r)));
      void load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể mở chi tiết góp ý.');
    } finally {
      setLoadingDetail(false);
    }
  }, [load]);

  const submitReply = useCallback(async (replyText) => {
    if (!selected?.id) return false;
    setReplying(true);
    try {
      const res = await adminFeedbackService.reply(selected.id, replyText);
      const updated = res?.data || res;
      setSelected(updated);
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setToast({ type: 'success', message: 'Đã gửi phản hồi góp ý tới khách hàng.' });
      void load();
      return true;
    } catch (err) {
      const msg = err?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(', ') : msg || 'Không thể gửi phản hồi.');
      return false;
    } finally {
      setReplying(false);
    }
  }, [selected, load]);

  const markAsRead = useCallback(async (id) => {
    try {
      const res = await adminFeedbackService.markRead(id);
      const updated = res?.data || res;
      setSelected(updated);
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setToast({ type: 'success', message: 'Đã đánh dấu góp ý là đã đọc.' });
      void load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Không thể đánh dấu đã đọc.');
    }
  }, [load]);

  return {
    rows, stats, pagination, filters, loading, error, toast, setToast,
    selected, setSelected, loadingDetail, replying,
    load, updateFilters, openFeedback, markAsRead, submitReply,
  };
}

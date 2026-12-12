import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminOrdersService } from '../services/adminOrders.service';
import { adminCategoriesService } from '../../services/services/adminCategories.service';
import { socketService } from '../../../services/socket/socketService';

export default function useOrdersManagement() {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({
    status: 'ALL', categoryId: 'ALL', paymentMethod: 'ALL', dateFrom: '', dateTo: '',
    search: searchParams.get('search') || '', page: 1, limit: 12,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailOrder, setDetailOrder] = useState(null);
  const [cancelOrderTarget, setCancelOrderTarget] = useState(null);
  const [mutating, setMutating] = useState(false);
  const [toast, setToast] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await adminOrdersService.getOrders(filters);
      setOrders(Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
      if (res?.pagination) setPagination(res.pagination);
    } catch (err) { setError(err?.response?.data?.message || err?.message || 'Không thể tải danh sách đơn hàng.'); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { void loadOrders(); }, [loadOrders]);

  useEffect(() => {
    adminCategoriesService.getCategories({ status: 'active' }).then((d) => setCategories(Array.isArray(d) ? d : d?.data || [])).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const refresh = () => void loadOrders();
    try {
      socketService?.connect?.(); socketService?.joinAdminRoom?.();
      ['order.created', 'order.status', 'order:status_changed'].forEach((ev) => socketService?.on?.(ev, refresh));
    } catch (_) {}
    return () => { try { ['order.created', 'order.status', 'order:status_changed'].forEach((ev) => socketService?.off?.(ev, refresh)); } catch (_) {} };
  }, [loadOrders]);

  const openDetail = useCallback(async (order) => {
    try { const full = await adminOrdersService.getOrderById(order.id); setDetailOrder(full?.data ?? full); }
    catch { setDetailOrder(order); }
  }, []);

  const updateOrderStatus = useCallback(async (id, status, note) => {
    setMutating(true);
    try {
      await adminOrdersService.updateOrderStatus(id, status, note);
      setToast({ type: 'success', message: `Đã chuyển đơn sang trạng thái ${status}.` });
      const full = await adminOrdersService.getOrderById(id); setDetailOrder(full?.data ?? full);
      await loadOrders();
    } catch (err) { setToast({ type: 'error', message: err?.response?.data?.message || err?.message || 'Không thể chuyển trạng thái.' }); }
    finally { setMutating(false); }
  }, [loadOrders]);

  const cancelOrder = useCallback(async (reason) => {
    if (!cancelOrderTarget) return;
    setMutating(true);
    try {
      await adminOrdersService.cancelOrder(cancelOrderTarget.id, reason);
      setToast({ type: 'success', message: 'Đã hủy đơn hàng theo yêu cầu quản trị.' });
      if (detailOrder?.id === cancelOrderTarget.id) setDetailOrder(null);
      setCancelOrderTarget(null); await loadOrders();
    } catch (err) { setToast({ type: 'error', message: err?.response?.data?.message || 'Không thể hủy đơn hàng này.' }); }
    finally { setMutating(false); }
  }, [cancelOrderTarget, detailOrder, loadOrders]);

  const updateFilter = useCallback((patch) => setFilters((p) => ({ ...p, ...patch, page: patch.page ?? 1 })), []);

  return {
    orders, categories, pagination, filters, loading, error, detailOrder, setDetailOrder,
    cancelOrderTarget, setCancelOrderTarget, mutating, toast, setToast, updateFilter,
    loadOrders, openDetail, updateOrderStatus, cancelOrder,
  };
}

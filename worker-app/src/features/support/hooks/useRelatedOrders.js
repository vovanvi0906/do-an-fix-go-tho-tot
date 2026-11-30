import { useCallback, useEffect, useState } from 'react';
import { supportService } from '../services/supportService';

const summary = (o) => ({
  id: o.id,
  code: `#${String(o.id).slice(0, 8).toUpperCase()}`,
  serviceName: o.service?.name || o.category?.name || 'Dịch vụ tại nhà',
  status: o.status,
});

// Only the worker's own orders (GET /orders is already scoped server-side).
export function useRelatedOrders(initialOrderId) {
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!initialOrderId) return undefined;
    let active = true;
    supportService.getOrder(initialOrderId)
      .then((res) => { const o = res?.order || res?.data || res; if (active && o?.id) setSelected(summary(o)); })
      .catch(() => active && setError('Không tải được thông tin đơn liên quan.'));
    return () => { active = false; };
  }, [initialOrderId]);
  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await supportService.listMyOrders();
      setOrders((res?.data || []).map(summary));
    } catch (e) {
      setError(e.message || 'Không tải được danh sách công việc.');
    } finally { setLoading(false); }
  }, []);
  return { orders, selected, setSelected, loading, error, loadOrders };
}

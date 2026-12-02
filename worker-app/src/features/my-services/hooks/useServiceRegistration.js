import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { socketService } from '../../../services/socket/socketService';
import { workerServicesApi } from '../services/workerServicesApi';
import { filterServices, uniqueCategories } from '../utils/buildServiceTree';
import { REQUEST_MAX, WORKER_SERVICE_SOCKET_EVENT } from '../constants/serviceStatus';
import { useCatalogRealtime } from './useCatalogRealtime';

// Selection survives category/search changes; it is only cleared after a confirmed success.
export function useServiceRegistration(onSubmitted) {
  const [catalog, setCatalog] = useState({ data: null, canRequest: false, loading: true, error: '' });
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [selected, setSelected] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const lock = useRef(false);
  const load = useCallback(async () => {
    setCatalog((c) => ({ ...c, loading: true, error: '' }));
    try {
      const res = await workerServicesApi.catalog();
      if (!Array.isArray(res?.data)) throw new Error('Chưa đọc được danh sách dịch vụ.');
      setCatalog({ data: res.data, canRequest: Boolean(res.canRequest), loading: false, error: '' });
    } catch (error) {
      setCatalog((c) => ({ ...c, loading: false, error: error.message || 'Không thể tải dịch vụ' }));
    }
  }, []);
  useFocusEffect(useCallback(() => {
    load();
    socketService?.on?.(WORKER_SERVICE_SOCKET_EVENT, load);
    return () => {
      socketService?.off?.(WORKER_SERVICE_SOCKET_EVENT, load);
    };
  }, [load]));
  useCatalogRealtime(load);
  const services = catalog.data || [];
  const categories = useMemo(() => uniqueCategories(services), [services]);
  const visible = useMemo(() => filterServices(services, query, categoryId), [services, query, categoryId]);
  const toggle = useCallback((id) => {
    setSubmitError('');
    setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.length >= REQUEST_MAX ? ids : [...ids, id]));
  }, []);
  const submit = useCallback(async () => {
    if (lock.current || !selected.length) return;
    lock.current = true;
    setSubmitting(true);
    setSubmitError('');
    try {
      const selectedSet = new Set(selected);
      const submittedNames = services.filter((s) => selectedSet.has(s.id)).map((s) => s.name);
      const res = await workerServicesApi.request(selected);
      if (!res?.requestedCount) throw new Error('Máy chủ chưa xác nhận yêu cầu đăng ký.');
      setSelected([]);
      onSubmitted({ ...res, submittedNames });
    } catch (error) {
      setSubmitError(error.message || 'Chưa gửi được đăng ký. Vui lòng thử lại.');
      if (error.status === 409) load(); // refresh statuses after a duplicate
    } finally {
      lock.current = false;
      setSubmitting(false);
    }
  }, [selected, services, onSubmitted, load]);
  return { ...catalog, reload: load, query, setQuery, categoryId, setCategoryId, categories, visible, selected, toggle, submit, submitting, submitError };
}

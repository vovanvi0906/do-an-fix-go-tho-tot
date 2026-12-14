import { useCallback, useMemo, useRef, useState } from 'react';

import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import { useFocusEffect } from 'expo-router';
import { socketService } from '../../../services/socket/socketService';
import { workerServicesApi } from '../services/workerServicesApi';
import { DEACTIVATE_CONFIRM, WORKER_SERVICE_SOCKET_EVENT } from '../constants/serviceStatus';
import { useCatalogRealtime } from './useCatalogRealtime';

// Single source: GET /workers/me/services. Refetches on focus, reconnect and review events.
export function useMyServices() {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [filter, setFilter] = useState('ALL');
  const [busyId, setBusyId] = useState(null);
  const generation = useRef(0);
  const load = useCallback(async () => {
    const request = ++generation.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const res = await workerServicesApi.listMine();
      if (!Array.isArray(res?.data) || !res.summary) throw new Error('Chưa đọc được danh sách dịch vụ. Vui lòng thử lại.');
      if (request === generation.current) setState({ data: res, loading: false, error: '' });
    } catch (error) {
      if (request === generation.current) setState((s) => ({ ...s, loading: false, error: error.message || 'Không thể tải dịch vụ' }));
    }
  }, []);
  useFocusEffect(useCallback(() => {
    load();
    socketService.on(WORKER_SERVICE_SOCKET_EVENT, load);
    socketService.on('connect', load);
    return () => {
      generation.current += 1;
      socketService.off(WORKER_SERVICE_SOCKET_EVENT, load);
      socketService.off('connect', load);
    };
  }, [load]));
  useCatalogRealtime(load);
  const items = useMemo(() => {
    const rows = state.data?.data || [];
    return filter === 'ALL' ? rows : rows.filter((r) => r.status === filter || (filter === 'INACTIVE' && r.status === 'DISABLED'));
  }, [state.data, filter]);
  const toggle = useCallback(async (item, isAvailable) => {
    if (busyId) return;
    setBusyId(item.id);
    try {
      const res = await workerServicesApi.setAvailability(item.id, isAvailable);
      if (res?.warning) Alert.alert('Lưu ý', res.warning);
      await load();
    } catch (error) {
      Alert.alert('Chưa cập nhật được dịch vụ', error.message);
      await load();
    } finally { setBusyId(null); }
  }, [busyId, load]);
  const deactivate = useCallback((item) => Alert.alert('Ngừng nhận dịch vụ?', DEACTIVATE_CONFIRM, [
    { text: 'Hủy', style: 'cancel' },
    { text: 'Ngừng nhận', style: 'destructive', onPress: () => toggle(item, false) },
  ]), [toggle]);
  const reactivate = useCallback((item) => toggle(item, true), [toggle]);
  return { ...state, items, filter, setFilter, reload: load, busyId, deactivate, reactivate };
}

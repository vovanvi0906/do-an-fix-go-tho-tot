import { useCallback, useEffect, useRef, useState } from 'react';
import { socketService } from '../../../services/socket/socketService';
import { workerServiceRequestsService as api, errorMessage } from '../services/workerServiceRequests.service';
import { WORKER_SERVICE_SOCKET_EVENT } from '../constants';

const DEFAULTS = { status: 'PENDING', categoryId: '', search: '', page: 1, limit: 20 };

// Server-side filters/pagination; stats are computed by the backend over all matching rows.
export function useServiceRequestList(workerId = '') {
  const [filters, setFilters] = useState(() => ({ ...DEFAULTS, ...(workerId ? { workerId } : {}) }));
  const [search, setSearch] = useState('');
  const [state, setState] = useState({ data: [], pagination: null, stats: null, loading: true, error: '' });
  const generation = useRef(0);
  useEffect(() => {
    setFilters(f => (f.workerId || '') === workerId ? f : { ...f, workerId, page: 1 });
  }, [workerId]);
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.search === search ? f : { ...f, search, page: 1 })), 350);
    return () => clearTimeout(t);
  }, [search]);
  const load = useCallback(async () => {
    const request = ++generation.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const res = await api.list(filters);
      if (request === generation.current) setState({ ...res, loading: false, error: '' });
    } catch (err) {
      if (request === generation.current) setState((s) => ({ ...s, loading: false, error: errorMessage(err) }));
    }
  }, [filters]);
  useEffect(() => { load(); return () => { generation.current += 1; }; }, [load]);
  useEffect(() => {
    socketService.connect();
    const onEvent = () => load();
    socketService.on(WORKER_SERVICE_SOCKET_EVENT, onEvent);
    return () => socketService.off(WORKER_SERVICE_SOCKET_EVENT, onEvent);
  }, [load]);
  const update = useCallback((patch) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 })), []);
  return { ...state, filters, update, search, setSearch, reload: load };
}

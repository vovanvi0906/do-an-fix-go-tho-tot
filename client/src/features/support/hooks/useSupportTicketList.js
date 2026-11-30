import { useCallback, useEffect, useRef, useState } from 'react';
import { socketService } from '../../../services/socket/socketService';
import { adminSupportService, errorMessage } from '../services/adminSupport.service';
import { SUPPORT_SOCKET_EVENT } from '../constants/supportConstants';

export const DEFAULT_FILTERS = {
  status: 'ALL', category: 'ALL', assignee: 'ALL', search: '', from: '', to: '',
  sortBy: 'lastActivityAt', sortOrder: 'desc', page: 1, limit: 10,
};
const toIso = (date, end) => (date ? new Date(`${date}T${end ? '23:59:59' : '00:00:00'}`).toISOString() : '');

// Server-side filtering/pagination; stats come from the backend over all matching rows.
export function useSupportTicketList() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [search, setSearch] = useState('');
  const [state, setState] = useState({ data: [], pagination: null, stats: null, loading: true, error: '' });
  const generation = useRef(0);
  useEffect(() => {
    const timer = setTimeout(() => setFilters((f) => (f.search === search ? f : { ...f, search, page: 1 })), 350);
    return () => clearTimeout(timer);
  }, [search]);
  const load = useCallback(async () => {
    const request = ++generation.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const res = await adminSupportService.list({ ...filters, from: toIso(filters.from), to: toIso(filters.to, true) });
      if (request === generation.current) setState({ ...res, loading: false, error: '' });
    } catch (err) {
      if (request === generation.current) setState((s) => ({ ...s, loading: false, error: errorMessage(err) }));
    }
  }, [filters]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    socketService.connect();
    const onEvent = () => load();
    socketService.on(SUPPORT_SOCKET_EVENT, onEvent);
    return () => socketService.off(SUPPORT_SOCKET_EVENT, onEvent);
  }, [load]);
  const update = useCallback((patch) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 })), []);
  const reset = useCallback(() => { setSearch(''); setFilters(DEFAULT_FILTERS); }, []);
  return { filters, update, reset, search, setSearch, reload: load, ...state };
}

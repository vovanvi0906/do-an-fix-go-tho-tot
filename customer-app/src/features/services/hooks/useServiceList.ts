import { useCallback, useEffect, useRef, useState } from 'react';
import { catalogService, type BackendService } from '../../../services/api/catalogService';
import { useCatalogRealtime } from './useCatalogRealtime';

export function useServiceList() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<BackendService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const page = useRef(0);
  const requestId = useRef(0);
  const pending = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async (reset = false) => {
    if (pending.current && !reset) return;
    const id = ++requestId.current;
    const nextPage = reset ? 1 : page.current + 1;
    pending.current = true;
    setLoading(true);
    setError('');
    if (reset) { setItems([]); setHasMore(false); setTotal(0); }
    try {
      const result = await catalogService.getServicesPage(undefined, undefined, { page: nextPage, limit: 20, search: query });
      if (id !== requestId.current) return;
      setItems(previous => reset ? result.items : [
        ...previous, ...result.items.filter(item => !previous.some(existing => existing.id === item.id)),
      ]);
      page.current = nextPage;
      setHasMore(result.hasMore);
      setTotal(result.total);
    } catch (err) {
      if (id === requestId.current) setError('Không tải được dịch vụ. Vui lòng thử lại.');
    } finally {
      if (id === requestId.current) { pending.current = false; setLoading(false); }
    }
  }, [query]);

  useEffect(() => {
    void load(true);
    return () => { requestId.current += 1; pending.current = false; };
  }, [load]);
  useCatalogRealtime(() => { void load(true); });

  return { search, setSearch, items, total, loading, error, hasMore,
    refresh: () => load(true), loadMore: () => load(false) };
}

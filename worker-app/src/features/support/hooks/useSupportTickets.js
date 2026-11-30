import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { socketService } from '../../../services/socket/socketService';
import { supportService } from '../services/supportService';
import { SUPPORT_SOCKET_EVENT } from '../constants/statuses';

const INITIAL = { items: [], page: 0, totalPages: 1, loading: true, loadingMore: false, error: '', moreError: '' };
const dedupe = (rows) => [...new Map(rows.map((r) => [r.id, r])).values()];

// Server-side status filter + pagination. A failed request is an error, never an empty list.
export function useSupportTickets(status) {
  const [state, setState] = useState(INITIAL);
  const generation = useRef(0);
  const load = useCallback(async (page = 1) => {
    const request = ++generation.current;
    setState((s) => (page === 1 ? { ...s, loading: true, error: '' } : { ...s, loadingMore: true, moreError: '' }));
    try {
      const res = await supportService.listTickets({ status, page, limit: 10 });
      if (!Array.isArray(res?.data) || !res?.pagination) throw new Error('Chưa đọc được danh sách yêu cầu. Vui lòng thử lại.');
      if (request !== generation.current) return;
      setState((s) => ({
        ...INITIAL, loading: false, page, totalPages: res.pagination.totalPages,
        items: page === 1 ? res.data : dedupe([...s.items, ...res.data]),
      }));
    } catch (error) {
      if (request !== generation.current) return;
      const message = error.message || 'Không thể tải yêu cầu hỗ trợ';
      setState((s) => (page === 1 ? { ...INITIAL, loading: false, error: message } : { ...s, loadingMore: false, moreError: message }));
    }
  }, [status]);

  useFocusEffect(useCallback(() => {
    load(1);
    const onEvent = () => load(1);
    socketService.on(SUPPORT_SOCKET_EVENT, onEvent);
    socketService.on('connect', onEvent);
    return () => {
      generation.current += 1;
      socketService.off(SUPPORT_SOCKET_EVENT, onEvent);
      socketService.off('connect', onEvent);
    };
  }, [load]));

  const hasMore = state.page < state.totalPages;
  const loadMore = useCallback(() => {
    if (hasMore && !state.loadingMore && !state.loading) load(state.page + 1);
  }, [hasMore, state.loadingMore, state.loading, state.page, load]);
  return { ...state, hasMore, refresh: () => load(1), loadMore };
}

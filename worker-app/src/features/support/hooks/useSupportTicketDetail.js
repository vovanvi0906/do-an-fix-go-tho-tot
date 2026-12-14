import { useCallback, useRef, useState } from 'react';

import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import { useFocusEffect } from 'expo-router';
import { socketService } from '../../../services/socket/socketService';
import { supportService } from '../services/supportService';
import { SUPPORT_SOCKET_EVENT } from '../constants/statuses';
import { useReplyQueue } from './useReplyQueue';

const mergeMessages = (current, incoming) =>
  [...new Map([...current, ...incoming].map((m) => [m.id, m])).values()].sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  );

export function useSupportTicketDetail(ticketId) {
  const [state, setState] = useState({ ticket: null, messages: [], loading: true, refreshing: false, error: '' });
  const [closing, setClosing] = useState(false);
  const live = useRef(false);
  const lastAt = useRef(null);
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: !s.ticket, refreshing: Boolean(s.ticket), error: '' }));
    try {
      const res = await supportService.getTicket(ticketId);
      if (!res?.ticket?.id) throw new Error('Không đọc được yêu cầu hỗ trợ.');
      if (!live.current) return;
      lastAt.current = res.messages.at(-1)?.createdAt || null;
      setState({ ticket: res.ticket, messages: res.messages, loading: false, refreshing: false, error: '' });
      supportService.markRead(ticketId).catch(() => {});
    } catch (error) {
      if (live.current) setState((s) => ({ ...s, loading: false, refreshing: false, error: error.message || 'Không thể tải yêu cầu' }));
    }
  }, [ticketId]);
  const addMessages = useCallback((incoming) => {
    if (!incoming.length) return;
    lastAt.current = incoming.at(-1).createdAt;
    setState((s) => ({ ...s, messages: mergeMessages(s.messages, incoming) }));
  }, []);
  // Replies only fetch messages newer than the last one; status changes reload the ticket.
  const onEvent = useCallback(async (event) => {
    if (event?.ticketId !== ticketId) return;
    if (event.type !== 'SUPPORT_TICKET_REPLIED') return load();
    try {
      const res = await supportService.listMessages(ticketId, lastAt.current);
      if (live.current) addMessages(res?.data || []);
      supportService.markRead(ticketId).catch(() => {});
    } catch { /* next focus reloads */ }
  }, [ticketId, load, addMessages]);
  useFocusEffect(useCallback(() => {
    live.current = true;
    load();
    socketService.on(SUPPORT_SOCKET_EVENT, onEvent);
    return () => { live.current = false; socketService.off(SUPPORT_SOCKET_EVENT, onEvent); };
  }, [load, onEvent]));
  const replies = useReplyQueue(ticketId, useCallback((m) => addMessages([m]), [addMessages]));
  const close = useCallback(async () => {
    setClosing(true);
    try {
      const res = await supportService.closeTicket(ticketId);
      setState((s) => ({ ...s, ticket: res.ticket }));
    } catch (error) {
      Alert.alert('Chưa đóng được yêu cầu', error.message);
    } finally { setClosing(false); }
  }, [ticketId]);
  return { ...state, reload: load, replies, close, closing };
}

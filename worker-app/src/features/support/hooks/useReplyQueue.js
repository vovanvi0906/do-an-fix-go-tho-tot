import { useCallback, useState } from 'react';
import { supportService } from '../services/supportService';
import { newClientRequestId } from '../utils/clientRequestId';

// Optimistic replies with sending/failed/retry. Retries reuse the same clientRequestId (no duplicates).
export function useReplyQueue(ticketId, onSent) {
  const [pending, setPending] = useState([]);
  const patch = (id, data) => setPending((list) => list.map((p) => (p.clientRequestId === id ? { ...p, ...data } : p)));
  const deliver = useCallback(async (item) => {
    patch(item.clientRequestId, { state: 'sending', error: '' });
    try {
      const res = await supportService.addMessage(ticketId, item.body, item.clientRequestId);
      if (!res?.message?.id) throw new Error('Máy chủ chưa xác nhận phản hồi.');
      setPending((list) => list.filter((p) => p.clientRequestId !== item.clientRequestId));
      onSent(res.message);
    } catch (error) {
      patch(item.clientRequestId, { state: 'failed', error: error.message || 'Gửi thất bại' });
    }
  }, [ticketId, onSent]);
  const send = useCallback((text) => {
    const body = text.trim();
    if (!body) return false;
    const item = { clientRequestId: newClientRequestId(), body, state: 'sending', createdAt: new Date().toISOString() };
    setPending((list) => [...list, item]);
    deliver(item);
    return true;
  }, [deliver]);
  const retry = useCallback((item) => deliver(item), [deliver]);
  const discard = useCallback((item) => setPending((l) => l.filter((p) => p.clientRequestId !== item.clientRequestId)), []);
  return { pending, send, retry, discard, sending: pending.some((p) => p.state === 'sending') };
}

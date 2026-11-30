import { useCallback, useEffect, useRef, useState } from 'react';
import { socketService } from '../../../services/socket/socketService';
import { adminSupportService, errorMessage } from '../services/adminSupport.service';
import { SUPPORT_SOCKET_EVENT } from '../constants/supportConstants';

const newRequestId = () =>
  globalThis.crypto?.randomUUID?.() || `adm-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

// Every mutation sends the version the admin is looking at; a 409 reloads fresh data.
export function useSupportTicketDetail(ticketId, onChanged) {
  const [state, setState] = useState({ ticket: null, messages: [], loading: true, error: '' });
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const replyId = useRef(newRequestId());
  const load = useCallback(async () => {
    if (!ticketId) return;
    setState((s) => ({ ...s, loading: !s.ticket || s.ticket.id !== ticketId, error: '' }));
    try {
      const res = await adminSupportService.detail(ticketId);
      setState({ ticket: res.ticket, messages: res.messages, loading: false, error: '' });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: errorMessage(err) }));
    }
  }, [ticketId]);
  useEffect(() => { setActionError(''); load(); }, [load]);
  useEffect(() => {
    const onEvent = (e) => { if (e?.ticketId === ticketId) load(); };
    socketService.on(SUPPORT_SOCKET_EVENT, onEvent);
    return () => socketService.off(SUPPORT_SOCKET_EVENT, onEvent);
  }, [ticketId, load]);
  const run = useCallback(async (kind, action) => {
    setBusy(kind);
    setActionError('');
    try {
      const res = await action();
      if (res?.ticket) setState({ ticket: res.ticket, messages: res.messages, loading: false, error: '' });
      onChanged?.();
      return true;
    } catch (err) {
      setActionError(errorMessage(err));
      if (err?.response?.status === 409) load();
      return false;
    } finally { setBusy(''); }
  }, [load, onChanged]);
  const version = state.ticket?.version;
  const changeStatus = (status, note) => run('status', () => adminSupportService.updateStatus(ticketId, { status, note, expectedVersion: version }));
  const assign = (adminId) => run('assign', () => adminSupportService.assign(ticketId, { adminId: adminId || null, expectedVersion: version }));
  const reply = async (body) => {
    const ok = await run('reply', async () => {
      const res = await adminSupportService.reply(ticketId, body, replyId.current);
      setState((s) => ({ ...s, messages: [...s.messages.filter((m) => m.id !== res.message.id), res.message] }));
    });
    if (ok) replyId.current = newRequestId(); // retries after failure reuse the same id
    return ok;
  };
  return { ...state, busy, actionError, reload: load, changeStatus, assign, reply };
}

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../../store/authStore';
import { tokenStorage } from '../../services/storage/tokenStorage';
import { notificationService } from './notificationService';
import { adminMenuGroups } from '../../routers/menuConfig';

const empty = { items: [], bySection: {}, unreadCount: 0, throughSequence: '0', hasMore: false, nextBefore: null };
const Context = createContext({ ...empty, loading: false, error: '', marking: false, refresh() {}, loadMore() {}, read() {}, seen() {} });
export const useAdminNotifications = () => useContext(Context);
const sectionFor = pathname => adminMenuGroups.flatMap(group => group.items).find(item => pathname === item.path || pathname.startsWith(item.path + '/'))?.id;

export function AdminNotificationsProvider({ children }) {
  const { user } = useAuth();
  const adminId = user?.id || user?.userId;
  const { pathname } = useLocation();
  const [data, setData] = useState(empty), [loading, setLoading] = useState(false), [error, setError] = useState('');
  const [marking, setMarking] = useState(0), [ready, setReady] = useState(false);
  const generation = useRef(0), request = useRef(0), snapshot = useRef(empty), visited = useRef(null);
  snapshot.current = data;
  const fetchData = useCallback(async (more = false) => {
    if (!adminId) return;
    const epoch = generation.current, version = ++request.current;
    setLoading(true);
    try {
      const response = await notificationService.list(more ? { before: snapshot.current.nextBefore } : {});
      if (epoch !== generation.current || version !== request.current) return;
      setData(previous => ({ ...response, items: more
        ? [...previous.items, ...response.items.filter(item => !previous.items.some(old => old.id === item.id))]
        : response.items }));
      setError(''); setReady(true);
    } catch (err) {
      if (epoch === generation.current && version === request.current) setError(err.response?.data?.message?.toString() || 'Chưa tải được thông báo.');
    } finally { if (epoch === generation.current && version === request.current) setLoading(false); }
  }, [adminId]);
  const refresh = useCallback(() => fetchData(false), [fetchData]);
  const mutate = useCallback(async action => {
    const epoch = generation.current;
    setMarking(count => count + 1);
    try { await action(); if (epoch === generation.current) await refresh(); }
    catch (err) { if (epoch === generation.current) setError(err.response?.data?.message?.toString() || 'Chưa đánh dấu được thông báo.'); }
    finally { if (epoch === generation.current) setMarking(count => Math.max(0, count - 1)); }
  }, [refresh]);
  const seen = useCallback(section => {
    const through = snapshot.current.throughSequence;
    if (!adminId || through === '0') return Promise.resolve();
    return mutate(() => notificationService.seen(through, section));
  }, [adminId, mutate]);
  const read = useCallback(id => mutate(() => notificationService.read(id)), [mutate]);

  useEffect(() => {
    generation.current += 1; request.current += 1; visited.current = null;
    setData(empty); setReady(false); setError(''); setMarking(0);
    if (!adminId) return;
    void refresh();
    const base = (import.meta.env.VITE_WS_URL || 'http://localhost:3000').replace(/\/(orders|admin-notifications)\/?$/, '').replace(/\/$/, '');
    const socket = io(`${base}/admin-notifications`, {
      auth: callback => callback({ token: tokenStorage.getAccessToken() }),
      transports: ['websocket', 'polling'], reconnection: true, reconnectionDelay: 1500,
    });
    let timer;
    const schedule = () => {
      clearTimeout(timer);
      if (document.visibilityState === 'hidden') return;
      timer = setTimeout(() => { void refresh(); }, 180);
    };
    socket.on('connect', schedule); socket.on('admin:ready', schedule); socket.on('admin:changes', schedule);
    const resume = () => { if (document.visibilityState !== 'hidden') { if (!socket.connected) socket.connect(); void refresh(); } };
    document.addEventListener('visibilitychange', resume); window.addEventListener('focus', resume);
    // The durable inbox also catches missed socket signals and changes made while offline.
    const poll = setInterval(resume, 15000);
    return () => {
      generation.current += 1; request.current += 1;
      clearTimeout(timer); clearInterval(poll); socket.disconnect();
      document.removeEventListener('visibilitychange', resume); window.removeEventListener('focus', resume);
    };
  }, [adminId, refresh]);

  useEffect(() => {
    if (!ready || visited.current === pathname) return;
    visited.current = pathname;
    const section = sectionFor(pathname);
    if (section && snapshot.current.bySection[section]) void seen(section);
  }, [pathname, ready, seen]);

  return <Context.Provider value={{ ...data, error, loading, marking: marking > 0, refresh,
    loadMore: () => fetchData(true), read, seen }}>{children}</Context.Provider>;
}

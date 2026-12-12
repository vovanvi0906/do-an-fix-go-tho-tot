import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { tokenStorage } from '../../../services/storage/tokenStorage';

export function useFaceReviewRealtime(onChange, onResync) {
  const callbacks = useRef({ onChange, onResync });
  callbacks.current = { onChange, onResync };
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    const base = (import.meta.env.VITE_WS_URL || 'http://localhost:3000').replace(/\/orders\/?$/, '').replace(/\/$/, '');
    const socket = io(`${base}/face-reviews`, {
      auth: done => done({ token: tokenStorage.getAccessToken() }),
      transports: ['websocket', 'polling'], reconnection: true,
    });
    const connect = () => { setConnected(true); callbacks.current.onResync(); };
    const disconnect = () => setConnected(false);
    const change = event => {
      if (event && typeof event.workerId === 'string') callbacks.current.onChange(event);
    };
    socket.on('connect', connect);
    socket.on('disconnect', disconnect);
    socket.on('connect_error', disconnect);
    socket.on('face-review:changed', change);
    // Reconcile metadata only if an event was missed; never periodically download images.
    const timer = setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        if (!socket.connected) socket.connect();
        callbacks.current.onResync();
      }
    }, 60000);
    const visible = () => { if (document.visibilityState === 'visible') callbacks.current.onResync(); };
    const authUpdated = () => { socket.disconnect(); if (tokenStorage.getAccessToken()) socket.connect(); };
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('auth:updated', authUpdated);
    return () => {
      clearInterval(timer); document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('auth:updated', authUpdated);
      socket.off('connect', connect); socket.off('disconnect', disconnect);
      socket.off('connect_error', disconnect); socket.off('face-review:changed', change);
      socket.disconnect();
    };
  }, []);
  return connected;
}

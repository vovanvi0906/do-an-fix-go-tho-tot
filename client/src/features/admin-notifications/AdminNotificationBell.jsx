import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, ChevronRight, RefreshCw, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdminNotifications } from './AdminNotificationsProvider';

const time = value => new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
export default function AdminNotificationBell() {
  const feed = useAdminNotifications();
  const [open, setOpen] = useState(false);
  const container = useRef(null), button = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!container.current?.contains(event.target)) setOpen(false); };
    const key = event => { if (event.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key); };
  }, [open]);
  return <div ref={container} className="relative">
    <button ref={button} type="button" aria-label={`Thông báo quản trị, ${feed.unreadCount} chưa đọc`} aria-expanded={open} aria-haspopup="dialog"
      onClick={() => { setOpen(value => !value); if (!open) void feed.refresh(); }}
      className="relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer">
      <Bell className="w-4 h-4" />
      {feed.unreadCount > 0 && <span className="absolute -top-1 -right-1 rounded-full bg-rose-500 text-white min-w-4 h-4 px-1 text-[9px] font-bold flex items-center justify-center">{feed.unreadCount > 99 ? '99+' : feed.unreadCount}</span>}
    </button>
    {open && <section role="dialog" aria-label="Thông báo quản trị" className="fixed sm:absolute top-16 sm:top-11 right-3 sm:right-0 left-3 sm:left-auto sm:w-[420px] z-50 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2">
        <div><h2 className="text-sm font-bold text-slate-900 dark:text-white">Thông báo quản trị</h2><p className="text-xs text-slate-500 mt-1">{feed.unreadCount} thay đổi chưa xem</p></div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Tải lại thông báo" disabled={feed.loading} onClick={feed.refresh} className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><RefreshCw size={15} /></button>
          <button type="button" aria-label="Đóng thông báo" onClick={() => { setOpen(false); button.current?.focus(); }} className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><X size={16} /></button>
        </div>
      </div>
      <button type="button" onClick={() => feed.seen()} disabled={feed.marking || !feed.unreadCount} className="w-full px-4 py-3 text-xs font-semibold text-blue-600 dark:text-blue-300 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 disabled:opacity-40"><CheckCheck size={15} />Đánh dấu tất cả đã đọc</button>
      <div className="max-h-[65vh] overflow-y-auto overscroll-contain">
        {feed.error && <div role="alert" className="m-3 p-3 rounded-lg text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40">{feed.error}</div>}
        {!feed.items.length && <p className="text-sm text-slate-500 text-center p-8">{feed.loading ? 'Đang tải thông báo...' : feed.error ? 'Thử tải lại để xem thông báo.' : 'Chưa có thay đổi mới.'}</p>}
        {feed.items.map(item => <button type="button" key={item.id} onClick={() => {
          if (!item.read) void feed.read(item.id);
          setOpen(false); navigate(item.href);
        }} className={`w-full text-left flex items-start gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 ${item.read ? '' : 'bg-blue-50/60 dark:bg-blue-950/20'}`}>
          <span aria-label={item.read ? 'Đã đọc' : 'Chưa đọc'} className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${item.read ? 'bg-slate-300 dark:bg-slate-600' : 'bg-rose-500'}`} />
          <div className="flex-1 min-w-0"><p className={`text-xs text-slate-900 dark:text-slate-100 ${item.read ? 'font-medium' : 'font-bold'}`}>{item.title}</p><p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{item.body}</p><time dateTime={item.createdAt} className="text-[10px] text-slate-400 mt-1.5 block">{time(item.createdAt)}</time></div>
          <ChevronRight size={14} className="text-slate-400 mt-1 shrink-0" />
        </button>)}
        {feed.hasMore && <button type="button" disabled={feed.loading} onClick={feed.loadMore} className="w-full p-3 text-xs font-semibold text-blue-600 dark:text-blue-300 disabled:opacity-50">{feed.loading ? 'Đang tải...' : 'Xem thêm thông báo'}</button>}
      </div>
    </section>}
  </div>;
}

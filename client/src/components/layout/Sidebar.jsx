import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, X, LogOut, ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { adminMenuGroups } from '../../routers/menuConfig';
import { useAuth } from '../../store/authStore';
import { useSidebarBadges } from '../../hooks/useSidebarBadges';
import { useAdminNotifications } from '../../features/admin-notifications/AdminNotificationsProvider';

const readPref = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export default function Sidebar({ isSidebarOpen, setIsSidebarOpen }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { badges } = useSidebarBadges();
  const { bySection, seen } = useAdminNotifications();

  const [collapsed, setCollapsed] = useState(() => readPref('fixgo_sidebar_collapsed', false));
  const [openGroups, setOpenGroups] = useState(() =>
    readPref('fixgo_sidebar_groups', { overview: true, 'users-partners': true, services: true, operations: true, finance: true, system: true })
  );

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem('fixgo_sidebar_collapsed', JSON.stringify(next)); } catch {}
  };

  const toggleGroup = (id) => {
    const next = { ...openGroups, [id]: !openGroups[id] };
    setOpenGroups(next);
    try { localStorage.setItem('fixgo_sidebar_groups', JSON.stringify(next)); } catch {}
  };

  return (
    <>
      {isSidebarOpen && (
        <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden" />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 h-full bg-white dark:bg-[#0b0f19] border-r border-slate-200/80 dark:border-slate-800/70 flex flex-col shrink-0 transition-all duration-200 lg:relative lg:translate-x-0 select-none ${collapsed ? 'lg:w-[74px] w-[260px]' : 'w-[264px]'} ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">FixGo</span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">MANAGER</span>
                </div>
                <span className="text-[10px] text-slate-400 block truncate">Quản Trị Hệ Thống</span>
              </div>
            )}
          </div>
          <button type="button" onClick={toggleCollapsed} title={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'} className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <button type="button" onClick={() => setIsSidebarOpen(false)} title="Đóng Menu" className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Menu quản trị" className="flex-1 overflow-y-auto py-3 px-2.5 space-y-3 no-scrollbar">
          {adminMenuGroups.map((group) => {
            const expanded = collapsed || openGroups[group.id] !== false;
            return (
              <div key={group.id} className="space-y-1">
                {!collapsed && (
                  <button type="button" onClick={() => toggleGroup(group.id)} className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer">
                    <span className="flex items-center gap-2">{group.title}{!expanded && group.items.some(item => bySection[item.id] > 0) && <span aria-label="Có thay đổi chưa xem" className="w-1.5 h-1.5 bg-rose-500 rounded-full" />}</span>
                    {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  </button>
                )}
                {expanded && group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.path === '/admin/dashboard' ? pathname === '/admin/dashboard' : pathname.startsWith(item.path);
                  const count = item.badgeKey ? Number(badges[item.badgeKey] || 0) : 0;
                  const unread = Number(bySection[item.id] || 0);
                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      title={unread > 0 ? `${item.title}: ${unread} thay đổi chưa xem` : collapsed ? item.title : undefined}
                      onClick={() => { setIsSidebarOpen(false); if (unread) void seen(item.id); }}
                      className={`relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors ${active ? 'bg-blue-50 dark:bg-slate-800/90 text-blue-700 dark:text-white font-bold border border-blue-200/60 dark:border-slate-700/60' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/40 font-medium'} ${collapsed ? 'justify-center' : ''}`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`} />
                      {!collapsed && <span className="flex-1 truncate">{item.title}</span>}
                      {!collapsed && unread > 0 && <span role="status" aria-label={`${item.title} có thay đổi chưa xem`} className="w-2 h-2 rounded-full bg-rose-500 shrink-0 ring-2 ring-rose-500/15" />}
                      {!collapsed && count > 0 && (
                        <span title={`${count} mục chờ xử lý`} className="px-1.5 py-0.5 min-w-[20px] text-center rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 font-mono">
                          {count > 99 ? '99+' : count}
                        </span>
                      )}
                      {collapsed && (count > 0 || unread > 0) && <span role="status" aria-label={`${item.title} có cập nhật`} className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-slate-200/80 dark:border-slate-800/60 bg-slate-50/50 dark:bg-[#090d16] shrink-0">
          <div className={`p-2 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80 flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-2'}`}>
            {!collapsed && (
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {(user?.fullName || user?.name || 'A').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user?.fullName || user?.name || 'Quản trị viên'}</p>
                  <p className="text-[10px] text-slate-500 truncate">{user?.email || 'admin@fixgo.vn'}</p>
                </div>
              </div>
            )}
            <button type="button" onClick={() => { logout(); navigate('/login'); }} title="Đăng xuất" className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

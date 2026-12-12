import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '../store/authStore';
import ThemeSelector from '../components/layout/ThemeSelector';
import Sidebar from '../components/layout/Sidebar';
import Breadcrumb from '../components/layout/Breadcrumb';
import { AdminNotificationsProvider } from '../features/admin-notifications/AdminNotificationsProvider';
import AdminNotificationBell from '../features/admin-notifications/AdminNotificationBell';

export default function AdminLayout() {
  return <AdminNotificationsProvider><AdminLayoutContent /></AdminNotificationsProvider>;
}

function AdminLayoutContent() {
  const location = useLocation();
  const { user } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="h-screen w-screen overflow-hidden bg-canvas flex font-sans text-text transition-colors duration-200">
      <Sidebar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />

      <div className="flex-1 flex flex-col h-full min-w-0">
        <header className="h-14 bg-surface border-b border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-5 flex items-center justify-between gap-3 shrink-0 z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Mở Menu Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Breadcrumb />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <AdminNotificationBell />
            <ThemeSelector />

            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Hệ thống trực tuyến</span>
            </div>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                {(user?.fullName || user?.name || 'U').charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 hidden md:block">
                {user?.fullName || user?.name || 'Quản trị viên'}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-2.5 sm:p-3.5 lg:p-4 flex flex-col min-h-0 overflow-hidden">
          <div className="bg-surface rounded-2xl border border-slate-200/80 dark:border-slate-800/90 p-3 sm:p-4 flex-1 min-h-0 flex flex-col overflow-hidden">
            <React.Fragment key={location.key}><Outlet /></React.Fragment>
          </div>
        </main>
      </div>
    </div>
  );
}

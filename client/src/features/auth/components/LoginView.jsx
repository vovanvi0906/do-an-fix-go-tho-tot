import React from 'react';
import { X } from 'lucide-react';
import BrandingPanel from './BrandingPanel';
import LoginForm from './LoginForm';
import ThemeSelector from '../../../components/layout/ThemeSelector';

export default function LoginView({ toast, onDismissToast, ...formProps }) {
  return <main className="relative flex min-h-dvh items-center justify-center bg-canvas px-4 pb-6 pt-20 text-text sm:px-6">
    {toast ? <div role={toast.type === 'error' ? 'alert' : 'status'} className={`fixed right-4 top-4 z-50 flex max-w-sm items-start gap-3 rounded-control border p-4 text-body shadow-sm ${toast.type === 'error' ? 'border-danger bg-danger-bg text-text' : 'border-success bg-success-bg text-success'}`}>
      <p className="flex-1">{toast.message}</p>
      <button type="button" onClick={onDismissToast} aria-label="Đóng thông báo" className="flex min-h-touch w-11 shrink-0 items-center justify-center rounded-control">
        <X aria-hidden="true" className="h-5 w-5" />
      </button>
    </div> : null}
    <div className="absolute right-4 top-4"><ThemeSelector /></div>
    <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-card border border-border bg-surface lg:grid-cols-12">
      <BrandingPanel /><LoginForm {...formProps} />
    </div>
  </main>;
}

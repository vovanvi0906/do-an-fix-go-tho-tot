import React from 'react';
import { ClipboardList, Users, Wallet } from 'lucide-react';

export default function BrandingPanel() {
  return <aside className="flex flex-col gap-8 border-b border-border bg-canvas p-6 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-10">
    <div className="flex items-center gap-3">
      <img src="/images/fixgo-logo.png" alt="FixGo" width="64" height="64" className="h-16 w-16 rounded-card object-contain" />
      <div><p className="text-lg font-semibold text-text">FixGo Manager</p><p className="text-body text-text-secondary">Quản lý dịch vụ tại nhà</p></div>
    </div>
    <div className="space-y-4 lg:my-auto">
      <h2 className="text-2xl font-semibold leading-8 text-text sm:text-3xl sm:leading-10">Vận hành rõ ràng.<br />Kết nối dịch vụ hiệu quả.</h2>
      <p className="max-w-md text-base leading-6 text-text-secondary">Theo dõi đơn hàng, quản lý đối tác thợ và kiểm tra giao dịch trong cùng một không gian làm việc.</p>
      <ul className="space-y-4 pt-4 text-body text-text-secondary">
        {[[ClipboardList, 'Theo dõi tiến trình đơn hàng'], [Users, 'Quản lý khách hàng và đối tác thợ'], [Wallet, 'Kiểm tra thanh toán và số dư ví']].map(([Icon, label]) =>
          <li key={label} className="flex items-start gap-3"><Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-brand" /><span>{label}</span></li>)}
      </ul>
    </div>
    <p className="text-caption text-text-muted">FixGo · Modern Service & Operations</p>
  </aside>;
}

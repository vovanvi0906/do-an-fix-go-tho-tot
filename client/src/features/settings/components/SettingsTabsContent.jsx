import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, Building, Compass, Mail, Phone, ShieldAlert } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import { formatCurrency } from '../../../utils/formatCurrency';

const inputCls = 'w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:border-blue-500';

export default function SettingsTabsContent({ activeTab, formData, setFormData, minimumBalance }) {
  if (activeTab === 'general') {
    return (
      <div className="p-5 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800 font-bold text-slate-900 dark:text-white">
          <Building className="w-4 h-4 text-blue-500" /> Thông tin nền tảng &amp; Liên hệ hỗ trợ
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="space-y-1 md:col-span-2 block font-semibold">
            Tên nền tảng
            <input value={formData.siteName} onChange={(e) => setFormData({ ...formData, siteName: e.target.value })} className={inputCls} />
          </label>
          <label className="space-y-1 block font-semibold">
            <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> Email hỗ trợ</span>
            <input type="email" value={formData.supportEmail} onChange={(e) => setFormData({ ...formData, supportEmail: e.target.value })} className={inputCls} />
          </label>
          <label className="space-y-1 block font-semibold">
            <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> Tổng đài hỗ trợ</span>
            <input value={formData.supportHotline} onChange={(e) => setFormData({ ...formData, supportHotline: e.target.value })} className={inputCls} />
          </label>
        </div>
      </div>
    );
  }

  if (activeTab === 'matching') {
    return (
      <div className="p-5 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-2"><Compass className="w-4 h-4 text-indigo-500" /> Vận hành, Khoảng cách &amp; Hoa hồng</span>
          <Badge tone="info">Ngưỡng ví thợ hiện hành: {formatCurrency(minimumBalance ?? 500000)}</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1 block font-semibold">
            Bán kính tìm thợ tối đa (km) <Badge tone="success">Đang thực thi</Badge>
            <input type="number" min="1" max="50" step="0.5" value={formData.maxSearchRadiusKm} onChange={(e) => setFormData({ ...formData, maxSearchRadiusKm: e.target.value })} className={inputCls} />
          </label>
          <label className="space-y-1 block font-semibold">
            Tỷ lệ hoa hồng mặc định (%) <Badge tone="success">Đang thực thi</Badge>
            <input type="number" min="0" max="100" step="0.01" value={formData.defaultCommissionRate} onChange={(e) => setFormData({ ...formData, defaultCommissionRate: e.target.value })} className={inputCls} />
            <span className="block text-[10.5px] font-normal text-slate-500 dark:text-slate-400">Áp dụng cho đơn mới; đơn đã tạo giữ nguyên tỷ lệ tại thời điểm đặt.</span>
          </label>
          <label className="space-y-1 block font-semibold">
            Timeout chờ nhận đơn (giây) <Badge tone="success">Đang thực thi</Badge>
            <input type="number" min="15" max="300" step="5" value={formData.orderTimeoutSeconds} onChange={(e) => setFormData({ ...formData, orderTimeoutSeconds: e.target.value })} className={inputCls} />
          </label>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Điều kiện ví ký quỹ &amp; Tài khoản nhận tiền FixGo</p>
            <p className="text-[11px] text-slate-500">Số dư ví tối thiểu để bật online ({formatCurrency(minimumBalance ?? 500000)}) được quản lý tập trung tại Thanh toán &amp; Ví tiền.</p>
          </div>
          <Link to="/admin/payments" className="text-blue-600 hover:underline font-semibold">Đi tới Thanh toán &amp; Ví</Link>
        </div>
        <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
          <span><strong>Tự động ghép đơn (autoMatching)</strong> — Tự động phát sóng thợ gần nhất</span>
          <input type="checkbox" checked={formData.autoMatching} onChange={(e) => setFormData({ ...formData, autoMatching: e.target.checked })} />
        </label>
      </div>
    );
  }

  if (activeTab === 'notifications') {
    return (
      <div className="p-5 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800 font-bold text-slate-900 dark:text-white">
          <Bell className="w-4 h-4 text-emerald-500" /> Thông báo &amp; Xác thực OTP
        </div>
        <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
          <span><strong>Thông báo thợ đã tới (notifyOnArrival)</strong> — Gửi push/socket tới khách</span>
          <input type="checkbox" checked={formData.notifyOnArrival} onChange={(e) => setFormData({ ...formData, notifyOnArrival: e.target.checked })} />
        </label>
        <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
          <span><strong>Bật xác thực SMS OTP (smsOtpEnabled)</strong> — Không hiển thị secret/API key tại Admin</span>
          <input type="checkbox" checked={formData.smsOtpEnabled} onChange={(e) => setFormData({ ...formData, smsOtpEnabled: e.target.checked })} />
        </label>
      </div>
    );
  }

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center gap-2 text-amber-800 dark:text-amber-300">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>Kích hoạt bảo trì (maintenanceMode) sẽ tạm chặn đơn mới từ Khách hàng và Thợ.</span>
      </div>
      <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
        <span className="flex items-center gap-2 font-bold text-rose-600"><ShieldAlert className="w-4 h-4" /> Bật chế độ bảo trì toàn hệ thống</span>
        <input type="checkbox" checked={formData.maintenanceMode} onChange={(e) => setFormData({ ...formData, maintenanceMode: e.target.checked })} />
      </label>
      <label className="space-y-1 block font-semibold">
        Thông điệp bảo trì
        <textarea rows={3} value={formData.maintenanceMessage} onChange={(e) => setFormData({ ...formData, maintenanceMessage: e.target.value })} className={inputCls} />
      </label>
    </div>
  );
}

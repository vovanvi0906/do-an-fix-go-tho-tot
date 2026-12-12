import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Compass, Globe, RotateCcw, Save, ShieldAlert } from 'lucide-react';
import { adminSettingsService } from '../services/adminSettings.service';
import SettingsTabsContent from '../components/SettingsTabsContent';
import ErrorState from '../../../components/feedback/ErrorState';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import ToastBanner from '../../../components/feedback/ToastBanner';
import Button from '../../../components/ui/Button';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

const TABS = [
  { key: 'general', label: 'Thông tin chung', icon: Globe },
  { key: 'matching', label: 'Vận hành & Hoa hồng', icon: Compass },
  { key: 'notifications', label: 'Thông báo & Bảo mật', icon: Bell },
  { key: 'maintenance', label: 'Bảo trì hệ thống', icon: ShieldAlert },
];

export default function SystemSettingsPage() {
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [meta, setMeta] = useState({ updatedAt: null, minimumBalance: 500000 });
  const [formData, setFormData] = useState({
    siteName: '', supportEmail: '', supportHotline: '', maxSearchRadiusKm: 15, defaultCommissionRate: 15,
    orderTimeoutSeconds: 60, autoMatching: true, notifyOnArrival: true, smsOtpEnabled: true, maintenanceMode: false, maintenanceMessage: '',
  });

  const fetchSettings = useCallback(async () => {
    setLoading(true); setLoadError('');
    try {
      const r = await adminSettingsService.getSettings();
      setFormData({
        siteName: r.siteName || '', supportEmail: r.supportEmail || '', supportHotline: r.supportHotline || '',
        maxSearchRadiusKm: r.maxSearchRadiusKm ?? 15, defaultCommissionRate: r.defaultCommissionRate ?? 15,
        orderTimeoutSeconds: r.orderTimeoutSeconds ?? 60, autoMatching: Boolean(r.autoMatching),
        notifyOnArrival: Boolean(r.notifyOnArrival), smsOtpEnabled: Boolean(r.smsOtpEnabled),
        maintenanceMode: Boolean(r.maintenanceMode), maintenanceMessage: r.maintenanceMessage || '',
      });
      setMeta({ updatedAt: r.updatedAt || null, minimumBalance: Number(r.workerMinimumBalance ?? 500000) });
    } catch (err) { setLoadError(err?.response?.data?.message || 'Không thể tải cấu hình hệ thống từ máy chủ.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void fetchSettings(); }, [fetchSettings]);

  const handleConfirmSave = async () => {
    setSaving(true);
    try {
      const payload = { ...formData, maxSearchRadiusKm: Number(formData.maxSearchRadiusKm), defaultCommissionRate: Number(formData.defaultCommissionRate), orderTimeoutSeconds: Number(formData.orderTimeoutSeconds) };
      const res = await adminSettingsService.updateSettings(payload);
      const saved = res?.settings || res;
      if (saved?.updatedAt) setMeta((m) => ({ ...m, updatedAt: saved.updatedAt }));
      setConfirmOpen(false); setToast({ type: 'success', message: 'Đã lưu cấu hình hệ thống thành công.' });
    } catch (err) { setToast({ type: 'error', message: err?.response?.data?.message || 'Lỗi khi lưu cấu hình.' }); }
    finally { setSaving(false); }
  };

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Cài đặt hệ thống</h1>
          <p className="text-xs text-slate-500">Cấu hình tham số vận hành toàn nền tảng {meta.updatedAt ? `• Cập nhật gần nhất: ${formatVietnameseDateTime(meta.updatedAt)}` : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={fetchSettings} disabled={loading || saving}><RotateCcw className="w-3.5 h-3.5" /> Khôi phục</Button>
          <Button size="sm" variant="primary" onClick={() => setConfirmOpen(true)} disabled={loading || saving || Boolean(loadError)} loading={saving}><Save className="w-3.5 h-3.5" /> Lưu cấu hình</Button>
        </div>
      </div>
      {loadError && <ErrorState message={loadError} onRetry={fetchSettings} />}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
        {TABS.map((t) => (
          <button key={t.key} type="button" onClick={() => setActiveTab(t.key)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${activeTab === t.key ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-xs' : 'text-slate-600 dark:text-slate-300'}`}>
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>
      {!loadError && <SettingsTabsContent activeTab={activeTab} formData={formData} setFormData={setFormData} minimumBalance={meta.minimumBalance} />}
      <ConfirmDialog isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} loading={saving} tone="warning" title="Xác nhận cập nhật cấu hình hệ thống" message="Thay đổi tham số tìm thợ, timeout, hoa hồng hoặc chế độ bảo trì sẽ áp dụng ngay trên DB hệ thống. Bạn chắc chắn muốn lưu?" confirmLabel="Lưu cấu hình" onConfirm={handleConfirmSave} />
    </div>
  );
}

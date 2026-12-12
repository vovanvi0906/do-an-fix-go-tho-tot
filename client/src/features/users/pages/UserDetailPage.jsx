import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, Unlock } from 'lucide-react';
import { apiClient } from '../../../services/api/client';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Loading from '../../../components/feedback/Loading';
import ErrorState from '../../../components/feedback/ErrorState';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';
import ToastBanner from '../../../components/feedback/ToastBanner';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

export default function UserDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const res = await apiClient.get(`/admin/directory/users/${id}`); setData(res.data?.data ?? res.data); }
    catch (err) { setError(err?.response?.data?.message || 'Không tải được hồ sơ người dùng.'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  const toggleStatus = async () => {
    if (!data) return;
    const nextStatus = data.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
    setMutating(true);
    try {
      await apiClient.patch(`/admin/directory/users/${id}/status`, { status: nextStatus });
      setConfirmOpen(false);
      setToast({ type: 'success', message: `Đã chuyển trạng thái tài khoản sang ${nextStatus}.` });
      await load();
    } catch (err) { setToast({ type: 'error', message: err?.response?.data?.message || 'Không thể cập nhật trạng thái.' }); }
    finally { setMutating(false); }
  };

  if (loading) return <div className="p-5"><Loading rows={6} /></div>;
  if (error) return <div className="p-5"><ErrorState message={error} onRetry={load} /></div>;
  if (!data) return null;

  return (
    <div className="p-4 sm:p-5 space-y-4 text-xs">
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/admin/users" className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-600 font-semibold">
          <ArrowLeft className="w-4 h-4" /> Quay lại danh sách người dùng
        </Link>
        {data.role !== 'ADMIN' && (
          <Button size="sm" variant={data.status === 'ACTIVE' ? 'danger' : 'success'} onClick={() => setConfirmOpen(true)}>
            {data.status === 'ACTIVE' ? <><Lock className="w-3.5 h-3.5" /> Khóa tài khoản</> : <><Unlock className="w-3.5 h-3.5" /> Mở khóa tài khoản</>}
          </Button>
        )}
      </div>
      <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">{data.name}</h1>
          <p className="text-slate-500">{data.phone} • {data.email || 'Chưa có email'} • Tham gia {formatVietnameseDateTime(data.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2"><Badge tone="info">{data.role}</Badge><Badge tone={data.status === 'ACTIVE' ? 'success' : 'danger'} dot>{data.status}</Badge></div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-2">
          <h2 className="font-bold text-sm text-slate-900 dark:text-white">Lịch sử đơn hàng ({data.orders?.length || 0})</h2>
          {(data.orders || []).slice(0, 8).map((o) => (
            <div key={o.id} className="flex justify-between gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
              <span>#{o.id.slice(0, 8)} • {o.service?.name || 'Dịch vụ'} ({o.status})</span>
              <strong className="font-mono">{formatCurrency(o.finalPrice ?? o.estimatedPrice ?? 0)}</strong>
            </div>
          ))}
          {!data.orders?.length && <p className="text-slate-400">Chưa có đơn hàng.</p>}
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-2">
          <h2 className="font-bold text-sm text-slate-900 dark:text-white">Hỗ trợ &amp; Góp ý ({(data.supportTickets?.length || 0) + (data.feedbacks?.length || 0)})</h2>
          {(data.supportTickets || []).map((t) => (
            <div key={t.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 flex justify-between"><span>[{t.ticketCode}] {t.subject}</span><Badge tone="neutral">{t.status}</Badge></div>
          ))}
          {(data.feedbacks || []).map((f) => (
            <div key={f.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 flex justify-between"><span>[{f.feedbackCode}] {f.title}</span><Badge tone="info">{f.status}</Badge></div>
          ))}
          {!data.supportTickets?.length && !data.feedbacks?.length && <p className="text-slate-400">Chưa có yêu cầu hỗ trợ hoặc góp ý.</p>}
        </div>
      </div>
      <ConfirmDialog isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} loading={mutating} tone={data.status === 'ACTIVE' ? 'danger' : 'success'} title={data.status === 'ACTIVE' ? 'Khóa tài khoản người dùng' : 'Mở khóa tài khoản'} message={`Xác nhận chuyển trạng thái tài khoản "${data.name}" sang ${data.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE'}?`} onConfirm={toggleStatus} />
    </div>
  );
}

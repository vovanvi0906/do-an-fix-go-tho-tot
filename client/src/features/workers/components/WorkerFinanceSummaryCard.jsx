import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Landmark, Wallet } from 'lucide-react';
import { workersAdminService } from '../services/workersAdminService';
import Badge from '../../../components/ui/Badge';
import { formatCurrency } from '../../../utils/formatCurrency';

export default function WorkerFinanceSummaryCard({ workerId }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    if (!workerId) return undefined;
    setLoading(true);
    const fn = workersAdminService?.getDirectoryDetail;
    if (!fn) { setLoading(false); return undefined; }
    fn(workerId)
      .then((res) => { if (alive) setDetail(res); })
      .catch(() => { if (alive) setDetail(null); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [workerId]);

  if (loading) return <div className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />;
  if (!detail) return null;

  const metrics = detail.metrics || {};
  const banks = detail.maskedBankAccounts || [];

  return (
    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Wallet className="w-4 h-4 text-blue-500" /> Hiệu suất &amp; Tài chính ví ký quỹ
        </span>
        <div className="flex items-center gap-2 text-[11px]">
          <Link to="/admin/payments" className="text-blue-600 hover:underline font-semibold">Xem ví &amp; sổ cái</Link>
          <Link to="/admin/bank-accounts" className="text-blue-600 hover:underline font-semibold">Ngân hàng thợ</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <div><span className="text-slate-400">Số dư ví</span><p className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(metrics.walletBalance ?? detail.workerWallet?.balance ?? 0)}</p></div>
        <div><span className="text-slate-400">Thu nhập ròng</span><p className="font-mono font-bold text-slate-900 dark:text-white">{formatCurrency(metrics.netEarnings ?? 0)}</p></div>
        <div><span className="text-slate-400">Hoa hồng đã đóng</span><p className="font-mono font-semibold text-blue-600 dark:text-blue-400">{formatCurrency(metrics.commissionTotal ?? 0)}</p></div>
        <div><span className="text-slate-400">Tỷ lệ hủy đơn</span><p className="font-mono font-semibold text-slate-800 dark:text-slate-200">{metrics.cancellationRate ?? 0}% ({metrics.cancelledOrders ?? 0})</p></div>
      </div>

      {banks.length > 0 && (
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <Landmark className="w-3.5 h-3.5 text-slate-400" />
          {banks.map((b) => (
            <Badge key={b.id} tone={b.status === 'VERIFIED' ? 'success' : 'neutral'}>
              {b.bankName} • ****{b.lastFour} {b.isDefault ? '(Mặc định)' : ''}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

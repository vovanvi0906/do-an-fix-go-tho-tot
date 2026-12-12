import React, { useEffect, useState } from 'react';
import { AlertTriangle, Banknote, Percent, ShieldCheck, Wallet } from 'lucide-react';
import financeService from '../financeService';
import ErrorState from '../../../components/feedback/ErrorState';
import Loading from '../../../components/feedback/Loading';
import Badge from '../../../components/ui/Badge';
import { formatCurrency } from '../../../utils/formatCurrency';

export default function FinanceOverviewTab({ walletPolicy }) {
  const [summary, setSummary] = useState(null);
  const [recon, setRecon] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, recRes] = await Promise.all([
        financeService.getCommissionSummary(),
        financeService.getReconciliation(),
      ]);
      setSummary(sumRes);
      setRecon(recRes);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không tải được tổng quan tài chính.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  if (loading) return <Loading rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const metrics = [
    { label: 'Tổng giá trị giao dịch (GMV)', value: formatCurrency(summary?.totalGmv || 0), note: 'Khách hàng thanh toán trên đơn', icon: Banknote },
    { label: 'Hoa hồng đã ghi nhận', value: formatCurrency(summary?.recordedCommission || 0), note: 'CommissionRecord tích lũy', icon: Percent },
    { label: 'Hoa hồng đã khấu trừ ví', value: formatCurrency(summary?.collectedCommission || 0), note: 'WalletTransaction(COMMISSION)', icon: ShieldCheck },
    { label: 'Ngưỡng ví tối thiểu', value: formatCurrency(walletPolicy?.minimumBalance ?? 500000), note: 'Áp dụng khi nhận đơn & rút tiền', icon: Wallet },
  ];

  const driftCount = recon?.summary?.mismatchedWallets || 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map((m) => (
          <div key={m.label} className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#111c2e]">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{m.label}</span>
              <m.icon className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-lg font-bold font-mono text-slate-900 dark:text-white mt-1.5">{m.value}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">{m.note}</p>
          </div>
        ))}
      </div>

      <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/20 text-xs space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4" />
          <span>Mô hình thanh toán hiện tại: Thu trực tiếp tại thợ (Offline / Chưa tích hợp cổng PG thật)</span>
          <Badge tone={driftCount > 0 ? 'danger' : 'success'}>
            {driftCount > 0 ? `${driftCount} ví lệch sổ ledger` : 'Sổ cái ví khớp'}
          </Badge>
        </div>
        <p className="text-amber-700 dark:text-amber-200/90 leading-relaxed">
          FixGo quản lý ví thợ theo mô hình ký quỹ nội bộ. Thao tác duyệt nạp/rút chỉ ghi nhận kết quả đối soát kế toán trong Database, không tự động chuyển khoản qua ngân hàng thật.
        </p>
      </div>
    </div>
  );
}

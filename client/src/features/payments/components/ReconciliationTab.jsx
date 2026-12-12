import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import financeService from '../financeService';
import DataTable from '../../../components/table/DataTable';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import ErrorState from '../../../components/feedback/ErrorState';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatVietnameseDateTime } from '../../../utils/formatDate';

export default function ReconciliationTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await financeService.getReconciliation());
    } catch (err) {
      setError(err?.response?.data?.message || 'Không tải được dữ liệu đối soát.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const columns = [
    { key: 'workerName', title: 'Thợ', render: (r) => <span className="font-semibold text-slate-900 dark:text-white">{r.workerName}</span> },
    { key: 'balance', title: 'Số dư DB hiện tại', cellClassName: 'font-mono text-right', render: (r) => formatCurrency(r.balance) },
    { key: 'ledgerSum', title: 'Tổng sổ ledger', cellClassName: 'font-mono text-right', render: (r) => formatCurrency(r.ledgerSum) },
    { key: 'drift', title: 'Chênh lệch (Drift)', cellClassName: 'font-mono font-bold text-right', render: (r) => <span className={r.drift !== 0 ? 'text-rose-600' : 'text-emerald-600'}>{r.drift > 0 ? '+' : ''}{formatCurrency(r.drift)}</span> },
    { key: 'txCount', title: 'Số bút toán', cellClassName: 'font-mono text-center', render: (r) => r.txCount },
    { key: 'matched', title: 'Trạng thái', render: (r) => <Badge tone={r.matched ? 'success' : 'danger'}>{r.matched ? 'Khớp sổ' : 'Lệch ledger'}</Badge> },
  ];

  const sum = data?.summary;

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#111c2e] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-500" />
          <span>Đối soát chỉ đọc (Read-Only): so sánh <code className="font-mono">WorkerWallet.balance</code> với tổng <code className="font-mono">WalletTransaction</code>.</span>
        </div>
        <Button size="sm" variant="secondary" onClick={load} disabled={loading}><RefreshCw className="w-3.5 h-3.5" /> Chạy kiểm tra</Button>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      {sum && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60"><span>Ví lệch sổ</span><p className="text-base font-bold font-mono text-rose-600 mt-1">{sum.mismatchedWallets} / {sum.totalWallets}</p></div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60"><span>Tổng chênh lệch</span><p className="text-base font-bold font-mono text-rose-600 mt-1">{formatCurrency(sum.totalDriftAmount)}</p></div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60"><span>Lệnh duyệt thiếu mã NH</span><p className="text-base font-bold font-mono text-amber-600 mt-1">{sum.approvedMissingBankRef}</p></div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60"><span>Đơn xong thiếu Payment/HH</span><p className="text-base font-bold font-mono text-amber-600 mt-1">{sum.completedMissingPaidPayment} / {sum.completedMissingCommission}</p></div>
        </div>
      )}

      {sum?.mismatchedWallets > 0 && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Phát hiện {sum.mismatchedWallets} ví có chênh lệch (thường do seed ban đầu chưa ghi bút toán mở ví). Hệ thống giữ chế độ chỉ đọc, không tự điều chỉnh số dư.</span>
        </div>
      )}

      <DataTable columns={columns} rows={data?.wallets || []} rowKey={(r) => r.walletId} loading={loading} emptyTitle="Chưa có ví thợ nào" />
      {data?.checkedAt && <p className="text-[11px] text-slate-400 text-right">Kiểm tra lúc: {formatVietnameseDateTime(data.checkedAt)}</p>}
    </div>
  );
}

import React from 'react';
import { Banknote, Clock3, Coins, Percent, ShieldCheck, Wallet } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatCurrency';

const ITEMS = [
  { key: 'totalGmv', label: 'Tổng giá trị đơn (GMV)', hint: 'Tổng thanh toán khách trả', icon: Banknote, tone: 'text-slate-900 dark:text-white' },
  { key: 'expectedCommission', label: 'Hoa hồng dự kiến', hint: 'Đơn đang thực hiện / chờ thanh toán', icon: Clock3, tone: 'text-amber-600 dark:text-amber-400' },
  { key: 'recordedCommission', label: 'Hoa hồng đã ghi nhận', hint: 'Sổ CommissionRecord', icon: Percent, tone: 'text-blue-600 dark:text-blue-400' },
  { key: 'collectedCommission', label: 'Hoa hồng đã khấu trừ ví', hint: 'Từ WalletTransaction(COMMISSION)', icon: ShieldCheck, tone: 'text-emerald-600 dark:text-emerald-400' },
  { key: 'uncollectedOrOffset', label: 'Chưa thu / Bù trừ ví', hint: 'Chênh lệch ghi nhận vs ví', icon: Wallet, tone: 'text-rose-600 dark:text-rose-400' },
  { key: 'totalWorkerEarnings', label: 'Thu nhập ròng của thợ', hint: 'GMV trừ hoa hồng nền tảng', icon: Coins, tone: 'text-indigo-600 dark:text-indigo-400' },
];

export default function CommissionKpis({ summary }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const val = summary?.[item.key] ?? 0;
        return (
          <div
            key={item.key}
            className="p-3.5 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
                {item.label}
              </span>
              <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 shrink-0">
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div>
              <p className={`text-base font-bold font-mono tracking-tight ${item.tone}`}>
                {formatCurrency(val)}
              </p>
              <p className="text-[10.5px] text-slate-400 dark:text-slate-500 mt-0.5 truncate" title={item.hint}>
                {item.hint}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

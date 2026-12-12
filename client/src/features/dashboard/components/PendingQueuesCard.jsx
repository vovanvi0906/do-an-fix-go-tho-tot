import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BellRing } from 'lucide-react';
import Badge from '../../../components/ui/Badge';

const QUEUES = [
  { key: 'workers', label: 'Hồ sơ thợ chờ duyệt', to: '/admin/workers?status=PENDING' },
  { key: 'worker-services', label: 'Dịch vụ thợ đăng ký', to: '/admin/worker-services' },
  { key: 'face-reviews', label: 'Xác thực FaceID chờ duyệt', to: '/admin/face-reviews' },
  { key: 'payments', label: 'Nạp / Rút tiền chờ đối soát', to: '/admin/payments' },
  { key: 'disputes', label: 'Khiếu nại & tranh chấp mở', to: '/admin/disputes' },
  { key: 'support', label: 'Ticket hỗ trợ mở', to: '/admin/support' },
  { key: 'feedback', label: 'Góp ý mới nhận', to: '/admin/feedback' },
];

export default function PendingQueuesCard({ queues = {} }) {
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
          <BellRing className="w-4 h-4 text-amber-500" />
          <span>Hàng đợi Admin cần xử lý</span>
        </div>
        <span className="text-[11px] text-slate-400">Số liệu thời gian thực từ DB</span>
      </div>
      <div className="space-y-1.5">
        {QUEUES.map((q) => {
          const count = queues?.[q.key] ?? 0;
          return (
            <Link
              key={q.key}
              to={q.to}
              className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-xs"
            >
              <span className="text-slate-700 dark:text-slate-200 font-medium">{q.label}</span>
              <span className="flex items-center gap-2">
                <Badge tone={count > 0 ? 'warning' : 'neutral'}>{count}</Badge>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

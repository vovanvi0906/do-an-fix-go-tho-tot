import React, { useEffect, useState } from 'react';
import { X, Send, CheckCircle2, User, Calendar } from 'lucide-react';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { FEEDBACK_CATEGORY_LABELS, FEEDBACK_STATUS_META } from '../constants/feedbackConstants';

export default function FeedbackDetailPanel({ item, loading, replying, onClose, onMarkRead, onReply }) {
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    setReplyText(item?.adminReply || '');
  }, [item?.id, item?.adminReply]);

  if (!item && !loading) return null;
  const status = FEEDBACK_STATUS_META[item?.status] || FEEDBACK_STATUS_META.NEW;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    await onReply(replyText.trim());
  };

  return (
    <aside className="w-full lg:w-[420px] shrink-0 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0f172a] flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <div>
          <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">{item?.feedbackCode}</span>
          <span className={`ml-2 inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold ${status.cls}`}>
            {status.label}
          </span>
        </div>
        <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        <div>
          <div className="text-[11px] font-semibold uppercase text-slate-400">
            {FEEDBACK_CATEGORY_LABELS[item?.category] || item?.category}
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">{item?.title}</h3>
          <p className="mt-2 text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{item?.content}</p>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#111827] border border-slate-200/70 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
            <User className="w-3.5 h-3.5 text-slate-400" />
            {item?.sender?.fullName || 'Khách hàng FixGo'} · {item?.sender?.phone || item?.sender?.email || '—'}
          </div>
          <div className="flex items-center gap-1.5 text-slate-500">
            <Calendar className="w-3.5 h-3.5 text-slate-400" /> Gửi lúc: {formatVietnameseDateTime(item?.createdAt)}
          </div>
        </div>

        {item?.adminReply ? (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> Đã phản hồi ({formatVietnameseDateTime(item.repliedAt)})
            </div>
            <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{item.adminReply}</p>
          </div>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2 bg-slate-50/70 dark:bg-[#111827]">
        {item?.status === 'NEW' && onMarkRead ? (
          <button
            type="button"
            onClick={() => onMarkRead(item.id)}
            className="w-full py-1.5 px-3 rounded-lg border border-blue-300 dark:border-blue-700 text-blue-600 dark:text-blue-400 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer"
          >
            Đánh dấu đã đọc
          </button>
        ) : null}

        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Phản hồi đến khách hàng
        </label>
        <textarea
          rows={3}
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Nhập nội dung phản hồi cho khách hàng..."
          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={replying || !replyText.trim()}
          className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          {replying ? 'Đang gửi...' : item?.adminReply ? 'Cập nhật phản hồi' : 'Gửi phản hồi tới khách hàng'}
        </button>
      </form>
    </aside>
  );
}

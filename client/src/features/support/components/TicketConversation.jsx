import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { formatVietnameseDateTime } from '../../../utils/formatDate';
import { MESSAGE_MAX } from '../constants/supportConstants';

export default function TicketConversation({ messages, canReply, busy, onReply }) {
  const [text, setText] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (text.trim() && (await onReply(text.trim()))) setText('');
  };
  return (
    <section className="space-y-2.5">
      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Trao đổi ({messages.length})</h3>
      <div className="space-y-2 max-h-72 overflow-auto pr-1" id="support-conversation">
        {!messages.length && <p className="text-xs text-slate-400">Chưa có phản hồi.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`p-2.5 rounded-lg text-xs ${m.sender.isStaff ? 'bg-blue-50 dark:bg-blue-500/10 ml-6' : 'bg-slate-100 dark:bg-slate-800/60 mr-6'}`}>
            <div className="flex justify-between gap-2 mb-1">
              <span className="font-semibold text-slate-800 dark:text-slate-100">{m.sender.isStaff ? `${m.sender.displayName} (Hỗ trợ)` : m.sender.displayName}</span>
              <span className="text-slate-400">{formatVietnameseDateTime(m.createdAt)}</span>
            </div>
            <p className="whitespace-pre-wrap text-slate-700 dark:text-slate-200">{m.body}</p>
          </div>
        ))}
      </div>
      {canReply ? (
        <form onSubmit={submit} className="flex gap-2 items-end">
          <textarea id="support-admin-reply" aria-label="Phản hồi người gửi" value={text} maxLength={MESSAGE_MAX} rows={2}
            onChange={(e) => setText(e.target.value)} placeholder="Phản hồi người gửi…"
            className="flex-1 p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] text-slate-800 dark:text-slate-100" />
          <button type="submit" disabled={!text.trim() || busy === 'reply'} aria-label="Gửi phản hồi"
            className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50 cursor-pointer">
            <Send className="w-4 h-4" />
          </button>
        </form>
      ) : <p className="text-xs text-slate-400">Yêu cầu đã đóng, không thể phản hồi.</p>}
    </section>
  );
}

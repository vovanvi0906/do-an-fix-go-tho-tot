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
      <h3 className="text-caption font-bold uppercase tracking-wide text-text-secondary">Trao đổi ({messages.length})</h3>
      <div className="space-y-2 max-h-72 overflow-auto pr-1" id="support-conversation">
        {!messages.length && <p className="text-caption text-text-muted">Chưa có phản hồi.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`p-2.5 rounded-lg text-xs ${m.sender.isStaff ? "bg-brand-tint dark:bg-blue-500/10 ml-6" : "bg-disabled-bg dark:bg-surface mr-6"}`}>
            <div className="flex justify-between gap-2 mb-1">
              <span className="font-semibold text-text dark:text-text">{m.sender.isStaff ? `${m.sender.displayName} (Hỗ trợ)` : m.sender.displayName}</span>
              <span className="text-text-muted">{formatVietnameseDateTime(m.createdAt)}</span>
            </div>
            <p className="whitespace-pre-wrap text-text dark:text-text">{m.body}</p>
          </div>
        ))}
      </div>
      {canReply ? (
        <form onSubmit={submit} className="flex gap-2 items-end">
          <textarea id="support-admin-reply" aria-label="Phản hồi người gửi" value={text} maxLength={MESSAGE_MAX} rows={2}
            onChange={(e) => setText(e.target.value)} placeholder="Phản hồi người gửi…"
            className="flex-1 p-2 text-caption rounded-lg border border-border dark:border-border bg-surface dark:bg-surface text-text dark:text-text" />
          <button type="submit" disabled={!text.trim() || busy === 'reply'} aria-label="Gửi phản hồi"
            className="p-2 rounded-lg bg-brand hover:bg-blue-500 text-white disabled:opacity-50 cursor-pointer">
            <Send className="w-4 h-4" />
          </button>
        </form>
      ) : <p className="text-caption text-text-muted">Yêu cầu đã đóng, không thể phản hồi.</p>}
    </section>
  );
}

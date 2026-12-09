import { useEffect, useRef, useState } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { formatTime } from '../../utils/formatters';

export default function ChatPanel({ messages, currentUserId, onSendMessage }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    try {
      await onSendMessage(trimmed);
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 px-4">
            <MessageSquare className="w-8 h-8 mb-2 opacity-60" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No messages yet</p>
            <p className="text-xs mt-1">Send a message to everyone in this meeting.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.senderId === currentUserId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-2 mb-1 px-1">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {isSelf ? 'You' : msg.senderName}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>
                <div
                  className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-sm break-words leading-relaxed ${
                    isSelf
                      ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 rounded-br-sm'
                      : 'bg-[#FAF9F6] dark:bg-white/[0.06] text-slate-900 dark:text-slate-100 border border-stone-200 dark:border-white/10 rounded-bl-sm'
                  }`}
                >
                  {msg.message}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-stone-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#070B13] flex items-center gap-2"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          maxLength={2000}
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D1424] border border-stone-200 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

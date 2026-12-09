import { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';

const BookingChatBox = ({ booking, onMessageSent }) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const messages = Array.isArray(booking?.messages) ? booking.messages : [];

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      setSending(true);
      const { data } = await api.post(`/booking/${booking._id}/messages`, { text: text.trim() });
      setText('');
      if (onMessageSent && data?.messages) onMessageSent(booking._id, data.messages);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pt-1.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
      >
        <MessageSquare className="w-3.5 h-3.5" />
        Chat ({messages.length})
      </button>

      {open && (
        <div className="mt-2 p-2.5 rounded-xl border border-border bg-secondary/20 space-y-2">
          {messages.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">No messages yet. Send a quick update about arrival or location.</p>
          ) : (
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {messages.map((m, idx) => (
                <div key={idx} className={`text-[11px] px-2.5 py-1.5 rounded-lg ${
                  m.senderRole === 'provider'
                    ? 'bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                    : 'bg-sky-500/10 text-sky-900 dark:text-sky-200'
                }`}>
                  <span className="font-bold mr-1.5">{m.senderName || m.senderRole}:</span>
                  <span>{m.text}</span>
                </div>
              ))}
            </div>
          )}
          <form onSubmit={handleSend} className="flex gap-1.5">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type message..."
              className="flex-1 px-2.5 py-1 rounded-lg bg-background border border-border text-xs"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3 h-3" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default BookingChatBox;

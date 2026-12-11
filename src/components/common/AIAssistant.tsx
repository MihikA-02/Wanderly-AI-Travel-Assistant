import React, { useState } from 'react';
import { Loader2, MessageSquare, Send, X } from 'lucide-react';
import { api } from '../../services/api';
import { Trip } from '../../types';

interface AIAssistantProps {
  activeTrip: Trip | undefined;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export const AIAssistant: React.FC<AIAssistantProps> = ({ activeTrip }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Ask me about your itinerary schedule, rain backup plans, or remaining trip budget.',
    },
  ]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextHistory: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const reply = await api.chatAssistant({
        message: trimmed,
        history: nextHistory,
        tripId: activeTrip?.id,
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            err instanceof Error
              ? `Could not reach assistant: ${err.message}`
              : 'Assistant request failed.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-16 lg:bottom-6 right-5 z-40 no-print">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Wayfarer assistant"
          className="inline-flex items-center gap-2 rounded-2xl border border-teal-500/40 bg-[#0F1728]/90 backdrop-blur-md text-white shadow-xl px-4 py-3 text-xs font-semibold hover:border-teal-400 transition-colors"
        >
          <MessageSquare className="w-4 h-4 text-teal-400" />
          <span>Trip Assistant</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[380px] rounded-[20px] border border-white/15 bg-[#0E1626]/90 backdrop-blur-xl shadow-2xl overflow-hidden flex flex-col max-h-[480px]">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <div>
              <p className="font-display text-sm font-bold text-white">Wayfarer Assistant</p>
              <p className="text-[11px] text-teal-400">
                {activeTrip ? `Context: ${activeTrip.destination}` : 'Workspace context'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-teal-500 text-slate-950 font-medium ml-8'
                    : 'bg-white/[0.06] text-slate-200 mr-6'
                }`}
              >
                {msg.content}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-400 px-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
                <span>Analyzing itinerary...</span>
              </div>
            )}
          </div>

          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {['Summarize Day 3 risks', 'Check remaining budget'].map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => sendMessage(quick)}
                className="text-[11px] rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 px-2.5 py-1 transition-colors"
              >
                {quick}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-white/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about activities, weather, budget..."
              className="flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 disabled:opacity-40 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

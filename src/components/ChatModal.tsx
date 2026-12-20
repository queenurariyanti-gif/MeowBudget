import { Send, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { ChatMessage } from '../types/finance';

interface ChatModalProps {
  open: boolean;
  contextSummary: string;
  initialPrompt?: string | null;
  onClose: () => void;
  onClearInitialPrompt: () => void;
}

const QUICK_PROMPTS = [
  'Evaluasi pengeluaranku bulan ini dong',
  'Kategori mana yang paling boros?',
  'Bantu atur strategi nabung minggu ini',
  'Pengeluaranku dibanding bulan lalu gimana?',
];

export function ChatModal({
  open,
  contextSummary,
  initialPrompt,
  onClose,
  onClearInitialPrompt,
}: ChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Hai meow! Aku MeowBot, teman diskusi keuanganmu. Kamu bisa tanya evaluasi bulan ini, kategori paling boros, atau curhat soal strategi nabung ya!',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [open, messages, loading]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          contextSummary,
        }),
      });
      const rawBody = await res.text();
      let data: { reply?: string; error?: string } = {};
      try {
        data = rawBody ? (JSON.parse(rawBody) as { reply?: string; error?: string }) : {};
      } catch {
        data = {};
      }
      if (!res.ok || !data.reply) {
        if (res.status === 404) {
          setErrorMsg(
            'Endpoint server MeowBot (/api/chat) tidak ditemukan. Pastikan fungsi /api sudah ikut ter-deploy ya.',
          );
        } else {
          setErrorMsg(
            data.error || 'Gagal mendapatkan balasan dari MeowBot. Cek GEMINI_API_KEY di server ya.',
          );
        }
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: data.reply || '',
        },
      ]);
    } catch {
      setErrorMsg('Koneksi ke server teman AI gagal. Pastikan koneksi internet lancar ya.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && initialPrompt) {
      onClearInitialPrompt();
      void sendMessage(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setErrorMsg(null);
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: 'Obrolan sudah dibersihkan! Mau bahas budget bulan ini atau target tabungan apa lagi nih?',
      },
    ]);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-berry-900/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop w-full sm:max-w-lg h-[88vh] sm:h-[640px] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border-2 border-pink-100 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white px-5 py-3.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/95 text-2xl flex items-center justify-center shadow-sm shrink-0">
              🐱
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base leading-tight truncate">
                MeowBot • Teman Keuangan
              </h3>
              <p className="text-[11px] font-semibold text-white/90 truncate">
                Membaca ringkasan catatanmu secara otomatis
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              title="Bersihkan obrolan"
              onClick={handleReset}
              className="btn-cute w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-cute w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 font-bold flex items-center justify-center"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-berry-50/40">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap shadow-sm ${
                    isUser
                      ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white font-semibold rounded-br-md'
                      : 'bg-white border border-pink-100 text-berry-800 font-semibold rounded-bl-md'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-pink-100 rounded-2xl rounded-bl-md px-4 py-2.5 text-xs font-bold text-pink-400 shadow-sm flex items-center gap-1.5">
                <span>🐾</span>
                <span>MeowBot lagi mikir...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-600">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Quick Prompts */}
        <div className="px-3.5 py-2 bg-white border-t border-pink-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(q)}
              className="btn-cute shrink-0 px-3 py-1 rounded-full bg-pink-50 hover:bg-pink-100 border border-pink-200 text-[11px] font-bold text-berry-700 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="p-3 bg-white border-t border-pink-100 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={input}
            maxLength={1200}
            disabled={loading}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanya apa saja soal keuanganmu..."
            className="flex-1 min-w-0 px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-xs sm:text-sm font-semibold text-berry-800 placeholder:text-pink-300"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Kirim pesan"
            className="btn-cute w-11 h-11 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white flex items-center justify-center shadow-sm shrink-0 disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

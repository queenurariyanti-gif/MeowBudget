import { useState } from 'react';
import {
  FIELD_LIMITS,
  formatRupiah,
  PAYMENT_PLATFORMS,
  sanitizeInitialBalances,
} from '../lib/constants';
import { InitialBalances, PaymentPlatform } from '../types/finance';

interface WelcomeSeedCardProps {
  email: string;
  busy: boolean;
  onStartWithDemo: (initialBalances: InitialBalances) => void;
  onStartClean: (initialBalances: InitialBalances) => void;
}

export function WelcomeSeedCard({
  email,
  busy,
  onStartWithDemo,
  onStartClean,
}: WelcomeSeedCardProps) {
  const [draft, setDraft] = useState<Record<PaymentPlatform, string>>({
    seabank: '',
    gopay: '',
    cash: '',
  });

  const parsed = sanitizeInitialBalances({
    seabank: Number(draft.seabank) || 0,
    gopay: Number(draft.gopay) || 0,
    cash: Number(draft.cash) || 0,
  });
  const totalStart = parsed.seabank + parsed.gopay + parsed.cash;

  return (
    <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-pastel text-center space-y-5 max-w-lg mx-auto my-8">
      <div className="text-5xl animate-float">😻</div>
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold text-berry-700">
          Selamat datang di MeowBudget!
        </h2>
        <p className="text-xs sm:text-sm font-semibold text-pink-500">
          Akun <span className="text-berry-700">{email}</span> sudah terhubung. Yuk isi saldo awal dompetmu dulu (boleh dikosongkan atau diubah nanti)!
        </p>
      </div>

      {/* Initial Wallet Balances */}
      <div className="text-left space-y-2.5 bg-berry-50/70 rounded-2xl p-4 border border-pink-100">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-sm font-bold text-berry-700 flex items-center gap-1.5">
            <span>👛</span> Saldo Awal Platform
          </p>
          <span className="text-xs font-bold text-pink-500">
            Total: <strong className="text-berry-700">{formatRupiah(totalStart)}</strong>
          </span>
        </div>

        <div className="space-y-2">
          {PAYMENT_PLATFORMS.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 border"
              style={{ background: p.bg, borderColor: p.border }}
            >
              <label
                htmlFor={`welcome-bal-${p.id}`}
                className="w-24 shrink-0 text-xs font-bold flex items-center gap-1.5"
                style={{ color: p.text }}
              >
                <span>{p.emoji}</span>
                <span>{p.label}</span>
              </label>
              <div className="relative flex-1 min-w-0">
                <span
                  className="absolute left-3 top-1/2 -translate-y-1/2 font-display font-bold text-xs"
                  style={{ color: p.color }}
                >
                  Rp
                </span>
                <input
                  id={`welcome-bal-${p.id}`}
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max={FIELD_LIMITS.MAX_MONEY}
                  step="any"
                  placeholder="0"
                  value={draft[p.id]}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      [p.id]: e.target.value,
                    }))
                  }
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-white focus:border-pink-400 focus:outline-none font-display text-sm font-bold text-berry-800 placeholder:text-pink-200"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => onStartWithDemo(parsed)}
          className="btn-cute w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-bold shadow-pastel hover:brightness-105 disabled:opacity-60"
        >
          {busy ? 'Menyiapkan...' : '🎀 Mulai dengan Data Contoh (Skincare, Pulsa, dll.)'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onStartClean(parsed)}
          className="btn-cute w-full py-3 px-4 rounded-2xl bg-white hover:bg-pink-50 text-berry-700 border-2 border-pink-200 font-bold text-sm disabled:opacity-60"
        >
          ✨ Mulai Bersih (Hanya Kategori Bawaan)
        </button>
      </div>
    </div>
  );
}

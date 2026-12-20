import { FormEvent, useEffect, useState } from 'react';
import {
  FIELD_LIMITS,
  formatRupiah,
  PAYMENT_PLATFORMS,
  sanitizeInitialBalances,
} from '../lib/constants';
import { InitialBalances, PaymentPlatform } from '../types/finance';

interface InitialBalanceModalProps {
  open: boolean;
  currentBalances: InitialBalances;
  saving: boolean;
  onClose: () => void;
  onSubmit: (balances: InitialBalances) => Promise<void>;
}

export function InitialBalanceModal({
  open,
  currentBalances,
  saving,
  onClose,
  onSubmit,
}: InitialBalanceModalProps) {
  const [draft, setDraft] = useState<Record<PaymentPlatform, string>>({
    seabank: '0',
    gopay: '0',
    cash: '0',
  });

  useEffect(() => {
    if (!open) return;
    setDraft({
      seabank: currentBalances.seabank > 0 ? String(currentBalances.seabank) : '',
      gopay: currentBalances.gopay > 0 ? String(currentBalances.gopay) : '',
      cash: currentBalances.cash > 0 ? String(currentBalances.cash) : '',
    });
  }, [open, currentBalances]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const parsed = sanitizeInitialBalances({
    seabank: Number(draft.seabank) || 0,
    gopay: Number(draft.gopay) || 0,
    cash: Number(draft.cash) || 0,
  });
  const totalStart = parsed.seabank + parsed.gopay + parsed.cash;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(parsed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-berry-900/40 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-pop w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border-2 border-pink-100 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
            <span>👛</span> Atur Saldo Awal Dompet
          </h3>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="btn-cute w-8 h-8 rounded-full bg-pink-50 text-pink-500 font-bold flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <p className="text-xs font-semibold text-pink-500">
          Masukkan saldo awal masing-masing platform. Saldo sekarang akan otomatis dihitung dari{' '}
          <strong className="text-berry-700">Saldo Awal + Pemasukan − Pengeluaran</strong>.
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {PAYMENT_PLATFORMS.map((p) => {
            const valNum = parsed[p.id];
            return (
              <div
                key={p.id}
                className="rounded-2xl p-3 border-2 space-y-1.5"
                style={{ background: p.bg, borderColor: p.border }}
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`init-bal-${p.id}`}
                    className="text-xs font-bold flex items-center gap-1.5"
                    style={{ color: p.text }}
                  >
                    <span className="text-base">{p.emoji}</span>
                    <span>Saldo Awal {p.label}</span>
                  </label>
                  <span className="text-[11px] font-bold" style={{ color: p.text }}>
                    {formatRupiah(valNum)}
                  </span>
                </div>
                <div className="relative">
                  <span
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 font-display font-bold text-sm"
                    style={{ color: p.color }}
                  >
                    Rp
                  </span>
                  <input
                    id={`init-bal-${p.id}`}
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
                    className="w-full pl-11 pr-3.5 py-2.5 rounded-xl bg-white border-2 border-white focus:border-pink-400 focus:outline-none font-display text-base font-bold text-berry-800 placeholder:text-pink-200"
                  />
                </div>
              </div>
            );
          })}

          <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-berry-50 border border-pink-100">
            <span className="text-xs font-bold text-pink-500">Total Saldo Awal</span>
            <span className="font-display text-base font-bold text-berry-700">
              {formatRupiah(totalStart)}
            </span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-cute w-full py-3 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-bold shadow-pastel hover:brightness-105 disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan Saldo Awal 🐾'}
          </button>
        </form>
      </div>
    </div>
  );
}

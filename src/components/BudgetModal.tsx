import { FormEvent, useEffect, useState } from 'react';
import { FIELD_LIMITS } from '../lib/constants';

interface BudgetModalProps {
  open: boolean;
  currentBudget: number;
  saving: boolean;
  onClose: () => void;
  onPlayPop: () => void;
  onSubmit: (budget: number) => Promise<void>;
}

const PRESETS = [
  { label: '500rb', value: 500000 },
  { label: '1 jt', value: 1000000 },
  { label: '1,5 jt', value: 1500000 },
  { label: '2,5 jt', value: 2500000 },
  { label: '5 jt', value: 5000000 },
];

export function BudgetModal({
  open,
  currentBudget,
  saving,
  onClose,
  onPlayPop,
  onSubmit,
}: BudgetModalProps) {
  const [valueStr, setValueStr] = useState(String(currentBudget));

  useEffect(() => {
    if (open) setValueStr(String(currentBudget));
  }, [open, currentBudget]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const val = Math.max(0, Number(valueStr) || 0);
    await onSubmit(val);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-berry-900/40 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-pop w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border-2 border-pink-100 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
            <span>💰</span> Atur Limit Bulanan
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
          Tentukan batas maksimal pengeluaran per bulan agar kucing MeowBudget bisa bantu mengingatkanmu!
        </p>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-bold text-pink-400">
              Rp
            </span>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              max={FIELD_LIMITS.MAX_MONEY}
              required
              value={valueStr}
              onChange={(e) => setValueStr(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none font-display text-lg font-bold text-berry-800"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => {
                  setValueStr(String(p.value));
                  onPlayPop();
                }}
                className="btn-cute px-2.5 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 text-xs font-bold text-pink-600"
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-cute w-full py-3 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold shadow-pastel disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan Limit 🐾'}
          </button>
        </form>
      </div>
    </div>
  );
}

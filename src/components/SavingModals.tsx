import { FormEvent, useEffect, useState } from 'react';
import {
  COLOR_PALETTES,
  computeSavingProgress,
  FIELD_LIMITS,
  formatCompactRupiah,
  formatRupiah,
  getCatGrowthStage,
  getPaletteByIndex,
  getTodayDateString,
  PAYMENT_PLATFORMS,
} from '../lib/constants';
import { PaymentPlatform, SavingGoal, SavingVisualMode } from '../types/finance';
import { GlassJarVisual, GrowingCatVisual } from './SavingVisuals';

const SAVING_EMOJIS = ['🫙', '🐱', '✈️', '💍', '📱', '💻', '🎓', '🏠', '💄', '🛍️', '🎁', '💖'];
const QUICK_AMOUNTS = [10000, 20000, 50000, 100000, 250000, 500000];

interface SavingGoalModalProps {
  open: boolean;
  existingGoal: SavingGoal | null;
  saving: boolean;
  onClose: () => void;
  onPlayPop: () => void;
  onSubmit: (payload: {
    id?: string;
    title: string;
    targetAmount: number;
    currentAmount?: number;
    emoji: string;
    visualMode: SavingVisualMode;
    paletteIndex: number;
    note: string;
  }) => Promise<void>;
}

export function SavingGoalModal({
  open,
  existingGoal,
  saving,
  onClose,
  onPlayPop,
  onSubmit,
}: SavingGoalModalProps) {
  const [title, setTitle] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [initialStr, setInitialStr] = useState('');
  const [emoji, setEmoji] = useState('🫙');
  const [visualMode, setVisualMode] = useState<SavingVisualMode>('jar');
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);
    if (existingGoal) {
      setTitle(existingGoal.title);
      setTargetStr(existingGoal.targetAmount > 0 ? String(existingGoal.targetAmount) : '');
      setInitialStr(existingGoal.currentAmount > 0 ? String(existingGoal.currentAmount) : '');
      setEmoji(existingGoal.emoji || '🫙');
      setVisualMode(existingGoal.visualMode || 'jar');
      setPaletteIndex(existingGoal.paletteIndex || 0);
      setNote(existingGoal.note || '');
    } else {
      setTitle('');
      setTargetStr('');
      setInitialStr('');
      setEmoji('🫙');
      setVisualMode('jar');
      setPaletteIndex(0);
      setNote('');
    }
  }, [open, existingGoal]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const pal = getPaletteByIndex(paletteIndex);
  const parsedTarget = Math.max(0, Number(targetStr) || 0);
  const parsedCurrent = Math.max(0, Number(initialStr) || 0);
  const previewProgress = computeSavingProgress(parsedCurrent, parsedTarget);
  const previewPercentForVisual = parsedCurrent > 0 ? previewProgress.percent : 40;
  const previewStage = getCatGrowthStage(previewPercentForVisual);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setLocalError('Isi nama celengan tabungan dulu ya!');
      return;
    }
    if (targetStr.trim() !== '' && (Number(targetStr) < 0 || !Number.isFinite(Number(targetStr)))) {
      setLocalError('Nominal target tidak boleh negatif ya.');
      return;
    }
    setLocalError(null);
    await onSubmit({
      id: existingGoal?.id,
      title: title.trim(),
      targetAmount: parsedTarget,
      currentAmount: parsedCurrent,
      emoji,
      visualMode,
      paletteIndex,
      note: note.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-berry-900/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-pop w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border-2 border-pink-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
            <span>{existingGoal ? '✏️' : '✨'}</span>
            {existingGoal ? 'Edit Celengan Tabungan' : 'Buat Celengan Tabungan'}
          </h3>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="btn-cute w-9 h-9 rounded-full bg-pink-50 text-pink-500 font-bold flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {/* Live Animation Preview */}
        <div className="flex items-center justify-center py-2 mb-2 bg-berry-50/70 rounded-2xl border border-pink-100 gap-4">
          {visualMode === 'jar' ? (
            <GlassJarVisual
              percent={previewPercentForVisual}
              color={pal.color}
              bgColor={pal.bg}
              idSuffix="preview"
              size="sm"
              centerLabel={parsedCurrent > 0 ? previewProgress.jarLabel : 'Yuk!'}
            />
          ) : (
            <GrowingCatVisual
              percent={previewPercentForVisual}
              accentColor={pal.color}
              size="sm"
              badgeLabel={
                previewProgress.hasTarget
                  ? undefined
                  : `LV.${previewStage.level}`
              }
            />
          )}
          <div className="text-left min-w-0 pr-2">
            <p className="font-display font-bold text-sm text-berry-700 truncate">
              {emoji} {title.trim() || 'Celengan Barumu'}
            </p>
            <p className="text-xs font-bold text-pink-500">
              {visualMode === 'jar' ? 'Animasi Botol Kaca' : 'Avatar Kucing Tumbuh'}
            </p>
            <p className="text-[11px] font-semibold text-pink-400">
              {parsedTarget > 0
                ? `Target: ${formatRupiah(parsedTarget)}`
                : 'Mode nabung bebas (tanpa target)'}
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {/* Animation Theme Selector */}
          <div>
            <label className="block text-xs font-bold text-berry-700 mb-1.5">
              Pilih Gaya Animasi *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setVisualMode('jar');
                  onPlayPop();
                }}
                className={`btn-cute py-2.5 px-3 rounded-2xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
                  visualMode === 'jar'
                    ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white border-pink-400 shadow-sm'
                    : 'bg-berry-50 text-berry-700 border-pink-100'
                }`}
              >
                <span className="text-base">🫙</span> Botol Kaca
              </button>
              <button
                type="button"
                onClick={() => {
                  setVisualMode('cat');
                  onPlayPop();
                }}
                className={`btn-cute py-2.5 px-3 rounded-2xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
                  visualMode === 'cat'
                    ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white border-pink-400 shadow-sm'
                    : 'bg-berry-50 text-berry-700 border-pink-100'
                }`}
              >
                <span className="text-base">🐱</span> Kucing Tumbuh
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="sav-title" className="block text-xs font-bold text-berry-700 mb-1">
              Nama Celengan Tabungan *
            </label>
            <input
              id="sav-title"
              type="text"
              required
              maxLength={FIELD_LIMITS.SAVING_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="contoh: Tabungan Bebas, Dana Darurat, Liburan"
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sav-initial" className="block text-xs font-bold text-berry-700 mb-1">
                {existingGoal ? 'Saldo Saat Ini (Rp)' : 'Saldo Awal (Opsional)'}
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-display font-bold text-pink-400 text-sm">
                  Rp
                </span>
                <input
                  id="sav-initial"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max={FIELD_LIMITS.MAX_MONEY}
                  placeholder="0"
                  value={initialStr}
                  onChange={(e) => setInitialStr(e.target.value)}
                  className="w-full pl-11 pr-3 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none font-display font-bold text-berry-800 placeholder:text-pink-300"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sav-target" className="block text-xs font-bold text-berry-700 mb-1">
                Target Nominal (Opsional)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-display font-bold text-pink-400 text-sm">
                  Rp
                </span>
                <input
                  id="sav-target"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max={FIELD_LIMITS.MAX_MONEY}
                  placeholder="Kosongkan = bebas"
                  value={targetStr}
                  onChange={(e) => setTargetStr(e.target.value)}
                  className="w-full pl-11 pr-3 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none font-display font-bold text-berry-800 placeholder:text-pink-300"
                />
              </div>
            </div>
          </div>
          <p className="text-[11px] font-semibold text-pink-400 -mt-1.5">
            Kosongkan target kalau mau nabung sebanyak yang kamu bisa. Botol & kucing tetap tumbuh otomatis tiap nabung!
          </p>

          <div>
            <label className="block text-xs font-bold text-berry-700 mb-1.5">Emoji</label>
            <div className="flex flex-wrap gap-1.5">
              {SAVING_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    setEmoji(em);
                    onPlayPop();
                  }}
                  className={`btn-cute w-9 h-9 rounded-xl text-lg flex items-center justify-center ${
                    emoji === em ? 'bg-pink-300 ring-2 ring-pink-500 scale-105' : 'bg-berry-50 hover:bg-pink-100'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-berry-700 mb-1.5">Warna Pastel</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTES.map((p, idx) => (
                <button
                  key={p.name}
                  type="button"
                  title={p.name}
                  onClick={() => {
                    setPaletteIndex(idx);
                    onPlayPop();
                  }}
                  className={`btn-cute w-8 h-8 rounded-full border-2 ${
                    idx === paletteIndex ? 'ring-2 ring-offset-2 ring-pink-400 scale-110' : 'opacity-80'
                  }`}
                  style={{ background: p.color, borderColor: '#ffffff' }}
                />
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="sav-note" className="block text-xs font-bold text-berry-700 mb-1">
              Catatan Motivasi (Opsional)
            </label>
            <input
              id="sav-note"
              type="text"
              maxLength={FIELD_LIMITS.SAVING_NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="contoh: Biar akhir tahun bisa liburan tenang!"
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-xs font-semibold text-berry-800 placeholder:text-pink-300"
            />
          </div>

          {localError && (
            <p className="text-xs font-bold text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              {localError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn-cute w-full py-3 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-bold shadow-pastel disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : '💾 Simpan Celengan'}
          </button>
        </form>
      </div>
    </div>
  );
}

interface SavingEntryModalProps {
  open: boolean;
  goal: SavingGoal | null;
  action: 'deposit' | 'withdraw';
  walletBalances: Record<PaymentPlatform, number>;
  saving: boolean;
  onClose: () => void;
  onPlayPop: () => void;
  onSubmit: (payload: {
    action: 'deposit' | 'withdraw';
    amount: number;
    platform: PaymentPlatform;
    date: string;
    note: string;
  }) => Promise<void>;
}

export function SavingEntryModal({
  open,
  goal,
  action,
  walletBalances,
  saving,
  onClose,
  onPlayPop,
  onSubmit,
}: SavingEntryModalProps) {
  const [amountStr, setAmountStr] = useState('');
  const [platform, setPlatform] = useState<PaymentPlatform>('seabank');
  const [date, setDate] = useState(getTodayDateString());
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setAmountStr('50000');
    // Pick the wallet with the highest current balance when transferring in
    if (action === 'deposit') {
      const best = [...PAYMENT_PLATFORMS].sort(
        (a, b) => (walletBalances[b.id] ?? 0) - (walletBalances[a.id] ?? 0),
      )[0];
      setPlatform(best?.id || 'seabank');
    } else {
      setPlatform('seabank');
    }
    setDate(getTodayDateString());
    setNote('');
    setLocalError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, goal, action]);

  if (!open || !goal) return null;

  const pal = getPaletteByIndex(goal.paletteIndex);
  const delta = Math.max(0, Number(amountStr) || 0);
  const afterAmount =
    action === 'deposit' ? goal.currentAmount + delta : Math.max(0, goal.currentAmount - delta);
  const beforeProgress = computeSavingProgress(goal.currentAmount, goal.targetAmount);
  const afterProgress = computeSavingProgress(afterAmount, goal.targetAmount);
  const stageBefore = getCatGrowthStage(beforeProgress.percent);
  const stageAfter = getCatGrowthStage(afterProgress.percent);

  const selectedPlatformMeta =
    PAYMENT_PLATFORMS.find((p) => p.id === platform) || PAYMENT_PLATFORMS[0];
  const currentWalletBal = walletBalances[platform] ?? 0;
  const afterWalletBal =
    action === 'deposit' ? currentWalletBal - delta : currentWalletBal + delta;
  const isInsufficientWallet = action === 'deposit' && delta > currentWalletBal;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!delta || delta <= 0) {
      setLocalError('Masukkan nominal lebih dari 0 ya!');
      return;
    }
    if (action === 'withdraw' && delta > goal.currentAmount) {
      setLocalError('Nominal tarik melebihi saldo tabungan saat ini.');
      return;
    }
    setLocalError(null);
    await onSubmit({
      action,
      amount: delta,
      platform,
      date,
      note: note.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-berry-900/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-pop w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border-2 border-pink-100 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
            <span>{action === 'deposit' ? '🪙' : '💸'}</span>
            {action === 'deposit' ? 'Transfer ke Tabungan' : 'Tarik ke Dompet'}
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

        <div className="flex items-center gap-3 bg-berry-50/80 rounded-2xl p-3 border border-pink-100">
          {goal.visualMode === 'jar' ? (
            <GlassJarVisual
              percent={afterProgress.percent}
              color={pal.color}
              bgColor={pal.bg}
              idSuffix={`entry-${goal.id}`}
              size="sm"
              centerLabel={afterProgress.jarLabel}
            />
          ) : (
            <GrowingCatVisual
              percent={afterProgress.percent}
              accentColor={pal.color}
              size="sm"
              badgeLabel={afterProgress.hasTarget ? undefined : `LV.${stageAfter.level}`}
            />
          )}
          <div className="min-w-0 space-y-0.5">
            <p className="font-display font-bold text-sm text-berry-700 truncate">
              {goal.emoji} {goal.title}
            </p>
            <p className="text-[11px] font-bold text-pink-400">
              Sekarang: {formatRupiah(goal.currentAmount)}
            </p>
            <p className="text-xs font-bold text-emerald-600">
              Setelah ini: {formatRupiah(afterAmount)}
              {afterProgress.displayPercent !== null ? ` (${afterProgress.displayPercent}%)` : ''}
            </p>
            {goal.visualMode === 'cat' && stageAfter.level > stageBefore.level && (
              <p className="text-[11px] font-bold text-pink-600">
                🎉 Kucing naik ke LV.{stageAfter.level} ({stageAfter.name})!
              </p>
            )}
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          <div>
            <label htmlFor="sav-entry-amt" className="block text-xs font-bold text-berry-700 mb-1">
              Nominal (Rp) *
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-bold text-pink-400">
                Rp
              </span>
              <input
                id="sav-entry-amt"
                type="number"
                inputMode="numeric"
                min="1"
                max={FIELD_LIMITS.MAX_MONEY}
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="w-full pl-12 pr-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none font-display text-lg font-bold text-berry-800"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setAmountStr(String(amt));
                    onPlayPop();
                  }}
                  className="btn-cute px-2.5 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 text-[11px] font-bold text-pink-600"
                >
                  {amt >= 1000 ? `${amt / 1000}rb` : amt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-berry-700">
              {action === 'deposit' ? 'Ambil dari Saldo Dompet:' : 'Kembalikan ke Saldo Dompet:'}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_PLATFORMS.map((p) => {
                const selected = platform === p.id;
                const bal = walletBalances[p.id] ?? 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPlatform(p.id);
                      onPlayPop();
                    }}
                    className="btn-cute py-2 px-1.5 rounded-2xl text-xs font-bold border-2 flex flex-col items-center justify-center gap-0.5"
                    style={
                      selected
                        ? { background: p.color, borderColor: p.color, color: '#ffffff' }
                        : { background: p.bg, borderColor: p.border, color: p.text }
                    }
                  >
                    <span className="flex items-center gap-1">
                      <span>{p.emoji}</span>
                      <span>{p.label}</span>
                    </span>
                    <span
                      className={`text-[10px] font-bold truncate max-w-full ${
                        selected ? 'text-white/95' : 'opacity-80'
                      }`}
                    >
                      {bal < 0 ? '-' : ''}Rp {formatCompactRupiah(Math.abs(bal))}
                    </span>
                  </button>
                );
              })}
            </div>
            <div
              className={`rounded-2xl px-3 py-2 text-[11px] font-bold border ${
                isInsufficientWallet
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-pink-50/70 border-pink-100 text-berry-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span>
                  {selectedPlatformMeta.emoji} {selectedPlatformMeta.label}
                </span>
                <span className={isInsufficientWallet ? 'text-rose-600' : 'text-emerald-700'}>
                  {formatRupiah(currentWalletBal)} → {formatRupiah(afterWalletBal)}
                </span>
              </div>
              {isInsufficientWallet && (
                <p className="text-[10px] font-semibold mt-0.5 text-amber-700">
                  Saldo {selectedPlatformMeta.label} kurang dari nominal transfer. Pastikan saldo awal dompet sudah sesuai di Ringkasan ya.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-2xl bg-berry-50 border-2 border-pink-100 text-xs font-bold text-berry-700"
            />
            <input
              type="text"
              maxLength={FIELD_LIMITS.SAVING_ENTRY_NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan singkat..."
              className="px-3 py-2 rounded-2xl bg-berry-50 border-2 border-pink-100 text-xs font-semibold text-berry-800 placeholder:text-pink-300"
            />
          </div>

          {localError && (
            <p className="text-xs font-bold text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              {localError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className={`btn-cute w-full py-3 rounded-2xl text-white font-display font-bold shadow-pastel disabled:opacity-60 ${
              action === 'deposit'
                ? 'bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400'
                : 'bg-gradient-to-r from-amber-400 to-rose-400'
            }`}
          >
            {saving
              ? 'Memproses transfer...'
              : action === 'deposit'
                ? `🫙 Transfer dari ${selectedPlatformMeta.label}`
                : `💸 Tarik ke ${selectedPlatformMeta.label}`}
          </button>
        </form>
      </div>
    </div>
  );
}

interface InitialSavingModalProps {
  open: boolean;
  currentBalance: number;
  saving: boolean;
  onClose: () => void;
  onSubmit: (amount: number) => Promise<void>;
}

export function InitialSavingModal({
  open,
  currentBalance,
  saving,
  onClose,
  onSubmit,
}: InitialSavingModalProps) {
  const [amountStr, setAmountStr] = useState('');

  useEffect(() => {
    if (!open) return;
    setAmountStr(currentBalance > 0 ? String(currentBalance) : '');
  }, [open, currentBalance]);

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
    const num = Math.max(0, Number(amountStr) || 0);
    await onSubmit(num);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-berry-900/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-pop w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border-2 border-pink-100 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
            <span>🏦</span> Saldo Awal Tabungan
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
          Masukkan tabungan lama yang sudah kamu punya sebelum pakai MeowBudget. Nilai ini otomatis ditambahkan ke total tabunganmu.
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
              placeholder="0"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none font-display text-lg font-bold text-berry-800 placeholder:text-pink-300"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-cute w-full py-3 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-bold shadow-pastel disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : '💾 Simpan Saldo Awal'}
          </button>
        </form>
      </div>
    </div>
  );
}


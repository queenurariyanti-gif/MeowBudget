import { FormEvent, useEffect, useState } from 'react';
import {
  FIELD_LIMITS,
  formatRupiah,
  getPaletteByIndex,
  INTERVAL_OPTIONS,
  normalizePlatform,
  PAYMENT_PLATFORMS,
  sanitizeImageUrl,
} from '../lib/constants';
import { Category, PaymentPlatform, RoutineItem } from '../types/finance';
import { ItemAvatar } from './ItemAvatar';

interface RoutineModalProps {
  open: boolean;
  existingItem: RoutineItem | null;
  categories: Category[];
  forcedCategoryId?: string | null;
  saving: boolean;
  onClose: () => void;
  onPlayPop: () => void;
  onQuickAddCategory: () => void;
  onSubmit: (payload: {
    id?: string;
    title: string;
    defaultAmount: number;
    categoryId: string;
    platform: PaymentPlatform;
    imageUrl: string;
    store: string;
    note: string;
    intervalMonths: number;
  }) => Promise<void>;
}

export function RoutineModal({
  open,
  existingItem,
  categories,
  forcedCategoryId,
  saving,
  onClose,
  onPlayPop,
  onQuickAddCategory,
  onSubmit,
}: RoutineModalProps) {
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [platform, setPlatform] = useState<PaymentPlatform>('seabank');
  const [imageUrl, setImageUrl] = useState('');
  const [intervalMonths, setIntervalMonths] = useState(1);
  const [store, setStore] = useState('');
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);
    if (existingItem) {
      setTitle(existingItem.title);
      setAmountStr(String(existingItem.defaultAmount));
      setCategoryId(existingItem.categoryId || categories[0]?.id || '');
      setPlatform(normalizePlatform(existingItem.platform));
      setImageUrl(existingItem.imageUrl || '');
      setIntervalMonths(existingItem.intervalMonths || 1);
      setStore(existingItem.store || '');
      setNote(existingItem.note || '');
    } else {
      setTitle('');
      setAmountStr('');
      setCategoryId(categories[0]?.id || '');
      setPlatform('seabank');
      setImageUrl('');
      setIntervalMonths(1);
      setStore('');
      setNote('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existingItem]);

  useEffect(() => {
    if (!open || categoryId || categories.length === 0) return;
    setCategoryId(categories[0].id);
  }, [open, categoryId, categories]);

  useEffect(() => {
    if (open && forcedCategoryId) {
      setCategoryId(forcedCategoryId);
    }
  }, [open, forcedCategoryId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const numericAmount = Number(amountStr) || 0;
  const selectedCat = categories.find((c) => c.id === categoryId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(amountStr);
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !amount || amount <= 0) {
      setLocalError('Isi nama barang dan harga patokan lebih dari 0 ya!');
      return;
    }
    if (!categoryId && categories.length === 0) {
      setLocalError('Buat kategori terlebih dahulu.');
      return;
    }
    setLocalError(null);
    await onSubmit({
      id: existingItem?.id,
      title: trimmedTitle,
      defaultAmount: amount,
      categoryId: categoryId || categories[0]?.id || '',
      platform,
      imageUrl: sanitizeImageUrl(imageUrl),
      store: store.trim(),
      note: note.trim(),
      intervalMonths,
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
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
            <span>{existingItem ? '✏️' : '🔁'}</span>
            {existingItem ? 'Edit Keperluan Rutin' : 'Tambah Keperluan Rutin'}
          </h3>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="btn-cute w-9 h-9 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-500 font-bold text-lg flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="rtn-title-input" className="block text-xs font-bold text-berry-700 mb-1">
              Nama Barang / Kebutuhan Rutin *
            </label>
            <input
              id="rtn-title-input"
              type="text"
              required
              maxLength={FIELD_LIMITS.TX_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="contoh: Sunscreen SPF 50+, Kuota Bulanan"
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rtn-amount-input" className="block text-xs font-bold text-berry-700 mb-1">
                Harga Patokan / Terakhir (Rp) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-display font-bold text-pink-400 text-sm">
                  Rp
                </span>
                <input
                  id="rtn-amount-input"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max={FIELD_LIMITS.MAX_MONEY}
                  step="any"
                  required
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  placeholder="89000"
                  className="w-full pl-11 pr-3 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none font-display font-bold text-berry-800 placeholder:text-pink-300"
                />
              </div>
              <p className="text-[11px] font-bold text-pink-400 mt-1 pl-1">
                Pratinjau: {formatRupiah(numericAmount)}
              </p>
            </div>

            <div>
              <label htmlFor="rtn-interval-select" className="block text-xs font-bold text-berry-700 mb-1">
                Frekuensi Beli Ulang
              </label>
              <select
                id="rtn-interval-select"
                value={intervalMonths}
                onChange={(e) => {
                  setIntervalMonths(Number(e.target.value));
                  onPlayPop();
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-bold text-berry-700"
              >
                {INTERVAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-berry-700">Pilih Kategori *</label>
              <button
                type="button"
                onClick={() => {
                  onPlayPop();
                  onQuickAddCategory();
                }}
                className="text-[11px] font-bold text-pink-500 hover:underline"
              >
                + Kategori baru
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const pal = getPaletteByIndex(cat.paletteIndex);
                const isSelected = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategoryId(cat.id);
                      onPlayPop();
                    }}
                    className="btn-cute px-3 py-1.5 rounded-2xl text-xs font-bold border-2 flex items-center gap-1.5 transition"
                    style={
                      isSelected
                        ? { background: pal.color, borderColor: pal.color, color: '#ffffff' }
                        : { background: pal.bg, borderColor: pal.border, color: pal.text }
                    }
                  >
                    {cat.emoji} {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-berry-700 mb-1.5">
              Platform Pembayaran Default
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_PLATFORMS.map((p) => {
                const isSelected = platform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPlatform(p.id);
                      onPlayPop();
                    }}
                    className="btn-cute py-2 px-2.5 rounded-2xl text-xs font-bold border-2 flex items-center justify-center gap-1.5 transition"
                    style={
                      isSelected
                        ? { background: p.color, borderColor: p.color, color: '#ffffff' }
                        : { background: p.bg, borderColor: p.border, color: p.text }
                    }
                  >
                    <span>{p.emoji}</span>
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="rtn-image-input" className="block text-xs font-bold text-berry-700 mb-1">
              Link Gambar Produk (Opsional)
            </label>
            <div className="flex items-center gap-2.5">
              <ItemAvatar
                imageUrl={imageUrl || selectedCat?.imageUrl}
                emoji={selectedCat?.emoji || '🔁'}
                alt={title || 'Preview produk rutin'}
                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border-2 border-pink-100 bg-berry-50 overflow-hidden"
                emojiClassName="text-xl"
              />
              <div className="flex-1 min-w-0">
                <input
                  id="rtn-image-input"
                  type="url"
                  maxLength={FIELD_LIMITS.IMAGE_URL_MAX}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://contoh.com/foto-produk.jpg"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-xs font-semibold text-berry-800 placeholder:text-pink-300"
                />
              </div>
            </div>
            <p className="text-[11px] font-semibold text-pink-400 mt-1 pl-1">
              Tempel link gambar (https://...) — kosongkan untuk pakai ikon kategori
            </p>
          </div>

          <div>
            <label htmlFor="rtn-store-input" className="block text-xs font-bold text-berry-700 mb-1">
              Toko / Aplikasi Langganan
            </label>
            <input
              id="rtn-store-input"
              type="text"
              maxLength={FIELD_LIMITS.TX_STORE_MAX}
              value={store}
              onChange={(e) => setStore(e.target.value)}
              placeholder="contoh: Shopee Mall, Sociolla, MyTelkomsel"
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300"
            />
          </div>

          <div>
            <label htmlFor="rtn-note-input" className="block text-xs font-bold text-berry-700 mb-1">
              Rincian Ukuran / Varian Default
            </label>
            <textarea
              id="rtn-note-input"
              rows={2}
              maxLength={FIELD_LIMITS.TX_NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="contoh: 50ml, refill pouch, shade natural..."
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300 resize-none"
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
            className="btn-cute w-full py-3 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-bold shadow-pastel hover:brightness-105 disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : '💾 Simpan ke Daftar Rutin'}
          </button>
        </form>
      </div>
    </div>
  );
}

import { FormEvent, useEffect, useState } from 'react';
import {
  FIELD_LIMITS,
  formatMonthLabel,
  formatRupiah,
  getCurrentMonthKey,
  getPaletteByIndex,
  getQuickSuggestionsForCategory,
  getTodayDateString,
  normalizePlatform,
  PAYMENT_PLATFORMS,
  sanitizeImageUrl,
} from '../lib/constants';
import {
  Category,
  ParsedNotification,
  PaymentPlatform,
  RoutineItem,
  Transaction,
  TransactionType,
} from '../types/finance';
import { ItemAvatar } from './ItemAvatar';

interface TransactionModalProps {
  open: boolean;
  existingTx: Transaction | null;
  repurchaseItem?: RoutineItem | null;
  prefillData?: ParsedNotification | null;
  categories: Category[];
  selectedMonth: string;
  defaultCategoryFilter: string;
  forcedCategoryId?: string | null;
  saving: boolean;
  onClose: () => void;
  onPlayPop: () => void;
  onQuickAddCategory: () => void;
  onSubmit: (payload: {
    id?: string;
    type: TransactionType;
    title: string;
    amount: number;
    categoryId: string;
    platform: PaymentPlatform;
    imageUrl: string;
    date: string;
    store: string;
    note: string;
    saveAsRoutine?: boolean;
    syncTemplatePrice?: boolean;
  }) => Promise<void>;
  onRequestDelete: (tx: Transaction) => void;
  onSaveExistingAsRoutine?: (tx: Transaction) => Promise<void>;
}

export function TransactionModal({
  open,
  existingTx,
  repurchaseItem = null,
  prefillData = null,
  categories,
  selectedMonth,
  defaultCategoryFilter,
  forcedCategoryId,
  saving,
  onClose,
  onPlayPop,
  onQuickAddCategory,
  onSubmit,
  onRequestDelete,
  onSaveExistingAsRoutine,
}: TransactionModalProps) {
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [platform, setPlatform] = useState<PaymentPlatform>('seabank');
  const [imageUrl, setImageUrl] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [store, setStore] = useState('');
  const [note, setNote] = useState('');
  const [saveAsRoutine, setSaveAsRoutine] = useState(false);
  const [syncTemplatePrice, setSyncTemplatePrice] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);
    setSaveAsRoutine(false);
    setSyncTemplatePrice(true);
    const currentKey = getCurrentMonthKey();
    const smartDate = selectedMonth === currentKey ? getTodayDateString() : `${selectedMonth}-01`;

    if (existingTx) {
      setTxType(existingTx.type);
      setAmountStr(String(existingTx.amount));
      setCategoryId(existingTx.categoryId || categories[0]?.id || '');
      setPlatform(normalizePlatform(existingTx.platform));
      setImageUrl(existingTx.imageUrl || '');
      setTitle(existingTx.title);
      setDate(existingTx.date);
      setStore(existingTx.store || '');
      setNote(existingTx.note || '');
    } else if (repurchaseItem) {
      setTxType('expense');
      setAmountStr(String(repurchaseItem.defaultAmount));
      setCategoryId(repurchaseItem.categoryId || categories[0]?.id || '');
      setPlatform(normalizePlatform(repurchaseItem.platform));
      setImageUrl(repurchaseItem.imageUrl || '');
      setTitle(repurchaseItem.title);
      setDate(smartDate);
      setStore(repurchaseItem.store || '');
      setNote(repurchaseItem.note || '');
    } else if (prefillData) {
      setTxType(prefillData.type);
      setAmountStr(prefillData.amount > 0 ? String(prefillData.amount) : '');
      const hint = (prefillData.categoryName || '').trim().toLowerCase();
      const matchedCat = hint
        ? categories.find(
            (c) =>
              c.name.trim().toLowerCase() === hint ||
              c.name.toLowerCase().includes(hint) ||
              hint.includes(c.name.toLowerCase()),
          )
        : undefined;
      const initialCat =
        matchedCat?.id ||
        (defaultCategoryFilter !== 'all'
          ? defaultCategoryFilter
          : categories[0]?.id || '');
      setCategoryId(prefillData.type === 'expense' ? initialCat : '');
      setPlatform(normalizePlatform(prefillData.platform));
      setImageUrl('');
      setTitle(prefillData.title || '');
      setDate(prefillData.date || smartDate);
      setStore(prefillData.store || '');
      setNote(prefillData.note || '');
    } else {
      setTxType('expense');
      setAmountStr('');
      const initialCat =
        defaultCategoryFilter !== 'all'
          ? defaultCategoryFilter
          : categories[0]?.id || '';
      setCategoryId(initialCat);
      setPlatform('seabank');
      setImageUrl('');
      setTitle('');
      setDate(smartDate);
      setStore('');
      setNote('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existingTx, repurchaseItem, prefillData, selectedMonth, defaultCategoryFilter]);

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

  const selectedCat = categories.find((c) => c.id === categoryId);
  const suggestions = getQuickSuggestionsForCategory(selectedCat?.name || '');
  const numericAmount = Number(amountStr) || 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(amountStr);
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !amount || amount <= 0 || !date) {
      setLocalError('Lengkapi nama item, nominal lebih dari 0, dan tanggal ya!');
      return;
    }
    if (txType === 'expense' && !categoryId && categories.length === 0) {
      setLocalError('Buat kategori terlebih dahulu sebelum mencatat pengeluaran.');
      return;
    }
    setLocalError(null);
    await onSubmit({
      id: existingTx?.id,
      type: txType,
      title: trimmedTitle,
      amount,
      categoryId: txType === 'expense' ? categoryId || categories[0]?.id || '' : '',
      platform,
      imageUrl: sanitizeImageUrl(imageUrl),
      date,
      store: store.trim(),
      note: note.trim(),
      saveAsRoutine: !existingTx && !repurchaseItem && txType === 'expense' ? saveAsRoutine : false,
      syncTemplatePrice: Boolean(repurchaseItem) ? syncTemplatePrice : false,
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
            <span>{repurchaseItem ? '🛍️' : existingTx ? '✏️' : '🐾'}</span>
            {repurchaseItem
              ? 'Re-purchase Barang Rutin'
              : existingTx
                ? 'Edit Catatan'
                : 'Catat Transaksi Baru'}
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

        {repurchaseItem && (
          <div className="mb-4 rounded-2xl bg-pink-50 border border-pink-200 px-3.5 py-2.5 text-xs font-bold text-berry-700 flex items-center gap-2">
            <span className="text-base">🔁</span>
            <span>
              Mencatat ulang untuk bulan{' '}
              <span className="text-pink-600">
                {date.length >= 7 ? formatMonthLabel(date.slice(0, 7)) : formatMonthLabel(selectedMonth)}
              </span>
              . Tinggal sesuaikan harga, tanggal, atau rinciannya!
            </span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {/* Expense / Income toggle (hidden in Re-purchase mode) */}
          {!repurchaseItem && (
            <div className="grid grid-cols-2 gap-2 bg-pink-50 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setTxType('expense');
                  onPlayPop();
                }}
                className={`btn-cute py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 ${
                  txType === 'expense'
                    ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-sm'
                    : 'text-pink-500 hover:bg-pink-100'
                }`}
              >
                <span>💸</span> Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => {
                  setTxType('income');
                  onPlayPop();
                }}
                className={`btn-cute py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 ${
                  txType === 'income'
                    ? 'bg-emerald-400 text-white shadow-sm'
                    : 'text-pink-500 hover:bg-pink-100'
                }`}
              >
                <span>💰</span> Pemasukan
              </button>
            </div>
          )}

          {/* Amount */}
          <div>
            <label htmlFor="tx-amount-input" className="block text-xs font-bold text-berry-700 mb-1">
              Nominal (Rp) *
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-bold text-pink-400">
                Rp
              </span>
              <input
                id="tx-amount-input"
                type="number"
                inputMode="numeric"
                min="1"
                max={FIELD_LIMITS.MAX_MONEY}
                step="any"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="contoh: 85000"
                className="w-full pl-12 pr-4 py-3 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none font-display text-lg font-bold text-berry-800 placeholder:text-pink-300"
              />
            </div>
            <p className="text-[11px] font-bold text-pink-400 mt-1 pl-1">
              Pratinjau: {formatRupiah(numericAmount)}
            </p>
          </div>

          {/* Payment Platform Picker */}
          <div>
            <label className="block text-xs font-bold text-berry-700 mb-1.5">
              {txType === 'income' ? 'Masuk ke Platform *' : 'Bayar Pakai Platform *'}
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

          {/* Category Picker (Expense only) */}
          {txType === 'expense' && (
            <>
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
                <p className="text-[11px] font-bold text-pink-400 mb-1.5">
                  ✨ Pilih cepat item rinci:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((text) => (
                    <button
                      key={text}
                      type="button"
                      onClick={() => {
                        setTitle(text);
                        onPlayPop();
                      }}
                      className="btn-cute px-2.5 py-1 rounded-xl bg-white hover:bg-pink-50 border border-pink-200 text-[11px] font-bold text-pink-600"
                    >
                      + {text}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Title */}
          <div>
            <label htmlFor="tx-title-input" className="block text-xs font-bold text-berry-700 mb-1">
              Nama Item / Keperluan *
            </label>
            <input
              id="tx-title-input"
              type="text"
              required
              maxLength={FIELD_LIMITS.TX_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="contoh: Sunscreen SPF 50+, Kuota Bulanan"
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300"
            />
          </div>

          {/* Date & Store */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tx-date-input" className="block text-xs font-bold text-berry-700 mb-1">
                Tanggal *
              </label>
              <input
                id="tx-date-input"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800"
              />
            </div>
            <div>
              <label htmlFor="tx-store-input" className="block text-xs font-bold text-berry-700 mb-1">
                Toko / Aplikasi / Provider
              </label>
              <input
                id="tx-store-input"
                type="text"
                maxLength={FIELD_LIMITS.TX_STORE_MAX}
                value={store}
                onChange={(e) => setStore(e.target.value)}
                placeholder="contoh: Shopee, Sociolla, Telkomsel"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300"
              />
            </div>
          </div>

          {/* Note */}
          <div>
            <label htmlFor="tx-note-input" className="block text-xs font-bold text-berry-700 mb-1">
              Rincian Merk / Varian / Catatan
            </label>
            <textarea
              id="tx-note-input"
              rows={2}
              maxLength={FIELD_LIMITS.TX_NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="contoh: 50ml, beli pas promo tanggal kembar, refill..."
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300 resize-none"
            />
          </div>

          {/* Optional Image URL */}
          <div>
            <label htmlFor="tx-image-input" className="block text-xs font-bold text-berry-700 mb-1">
              Link Gambar Produk (Opsional)
            </label>
            <div className="flex items-center gap-2.5">
              <ItemAvatar
                imageUrl={imageUrl || (txType === 'expense' ? selectedCat?.imageUrl : '')}
                emoji={txType === 'income' ? '💰' : selectedCat?.emoji || '🐾'}
                alt={title || 'Preview produk'}
                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border-2 border-pink-100 bg-berry-50 overflow-hidden"
                emojiClassName="text-xl"
              />
              <input
                id="tx-image-input"
                type="url"
                maxLength={FIELD_LIMITS.IMAGE_URL_MAX}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://contoh.com/foto-produk.jpg"
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-xs font-semibold text-berry-800 placeholder:text-pink-300"
              />
            </div>
            <p className="text-[11px] font-semibold text-pink-400 mt-1 pl-1">
              Tempel link gambar (https://...) — kosongkan untuk pakai emoji
            </p>
          </div>

          {/* Routine Options */}
          {repurchaseItem && (
            <label className="flex items-center gap-2.5 bg-berry-50 border border-pink-100 rounded-2xl px-3.5 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={syncTemplatePrice}
                onChange={(e) => setSyncTemplatePrice(e.target.checked)}
                className="w-4 h-4 accent-pink-500 rounded"
              />
              <span className="text-xs font-bold text-berry-700">
                Perbarui harga patokan &amp; rincian terbaru di daftar rutin
              </span>
            </label>
          )}

          {!existingTx && !repurchaseItem && txType === 'expense' && (
            <label className="flex items-center gap-2.5 bg-berry-50 border border-pink-100 rounded-2xl px-3.5 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={saveAsRoutine}
                onChange={(e) => setSaveAsRoutine(e.target.checked)}
                className="w-4 h-4 accent-pink-500 rounded"
              />
              <span className="text-xs font-bold text-berry-700">
                🔁 Simpan juga ke daftar Keperluan Rutin
              </span>
            </label>
          )}

          {existingTx && existingTx.type === 'expense' && onSaveExistingAsRoutine && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void onSaveExistingAsRoutine(existingTx)}
              className="btn-cute w-full py-2.5 rounded-2xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-berry-700 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <span>🔁</span> Jadikan Keperluan Rutin (untuk Re-purchase tiap bulan)
            </button>
          )}

          {localError && (
            <p className="text-xs font-bold text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              {localError}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-2">
            {existingTx && (
              <button
                type="button"
                disabled={saving}
                onClick={() => onRequestDelete(existingTx)}
                className="btn-cute px-4 py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-sm border border-rose-200 disabled:opacity-60"
              >
                🗑️ Hapus
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="btn-cute flex-1 py-3 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-bold shadow-pastel hover:brightness-105 disabled:opacity-60"
            >
              {saving
                ? 'Menyimpan...'
                : repurchaseItem
                  ? '🛍️ Simpan Re-purchase'
                  : '💾 Simpan Catatan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { FormEvent, useEffect, useState } from 'react';
import {
  COLOR_PALETTES,
  EMOJI_LIST,
  FIELD_LIMITS,
  getPaletteByIndex,
  sanitizeImageUrl,
} from '../lib/constants';
import { Category } from '../types/finance';
import { ItemAvatar } from './ItemAvatar';

interface CategoryModalProps {
  open: boolean;
  existingCat: Category | null;
  saving: boolean;
  onClose: () => void;
  onPlayPop: () => void;
  onSubmit: (payload: {
    id?: string;
    name: string;
    desc: string;
    limit: number;
    emoji: string;
    imageUrl: string;
    paletteIndex: number;
  }) => Promise<void>;
}

export function CategoryModal({
  open,
  existingCat,
  saving,
  onClose,
  onPlayPop,
  onSubmit,
}: CategoryModalProps) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [limitStr, setLimitStr] = useState('');
  const [emoji, setEmoji] = useState('💄');
  const [imageUrl, setImageUrl] = useState('');
  const [paletteIndex, setPaletteIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    if (existingCat) {
      setName(existingCat.name);
      setDesc(existingCat.desc || '');
      setLimitStr(existingCat.limit > 0 ? String(existingCat.limit) : '');
      setEmoji(existingCat.emoji || EMOJI_LIST[0]);
      setImageUrl(existingCat.imageUrl || '');
      setPaletteIndex(existingCat.paletteIndex || 0);
    } else {
      setName('');
      setDesc('');
      setLimitStr('');
      setEmoji('💄');
      setImageUrl('');
      setPaletteIndex(0);
    }
  }, [open, existingCat]);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    await onSubmit({
      id: existingCat?.id,
      name: trimmedName,
      desc: desc.trim(),
      limit: Math.max(0, Number(limitStr) || 0),
      emoji,
      imageUrl: sanitizeImageUrl(imageUrl),
      paletteIndex,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end sm:items-center justify-center bg-berry-900/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-pop w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border-2 border-pink-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
            <span>{existingCat ? '✏️' : '🎀'}</span>
            {existingCat ? 'Edit Kategori' : 'Tambah Kategori Baru'}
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
          {/* Live Badge Preview */}
          <div className="flex items-center justify-center py-2">
            <div
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl border-2 shadow-sm transition-all"
              style={{ background: pal.bg, borderColor: pal.border, color: pal.text }}
            >
              <ItemAvatar
                imageUrl={imageUrl}
                emoji={emoji}
                alt={name.trim() || 'Preview kategori'}
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 overflow-hidden bg-white/70 border border-white"
                emojiClassName="text-xl"
              />
              <span className="font-display font-bold text-base">
                {name.trim() || 'Nama Kategori'}
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="cat-name-input" className="block text-xs font-bold text-berry-700 mb-1">
              Nama Kategori *
            </label>
            <input
              id="cat-name-input"
              type="text"
              required
              maxLength={FIELD_LIMITS.CATEGORY_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="contoh: Makeup, Nail Art, Listrik"
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300"
            />
          </div>

          <div>
            <label htmlFor="cat-desc-input" className="block text-xs font-bold text-berry-700 mb-1">
              Contoh Rincian / Keterangan
            </label>
            <input
              id="cat-desc-input"
              type="text"
              maxLength={FIELD_LIMITS.CATEGORY_DESC_MAX}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="contoh: Lip tint, cushion, blush on..."
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300"
            />
          </div>

          <div>
            <label htmlFor="cat-limit-input" className="block text-xs font-bold text-berry-700 mb-1">
              Limit Budget / Bulan (Opsional)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-bold text-pink-400 text-sm">
                Rp
              </span>
              <input
                id="cat-limit-input"
                type="number"
                inputMode="numeric"
                min="0"
                max={FIELD_LIMITS.MAX_MONEY}
                step="any"
                value={limitStr}
                onChange={(e) => setLimitStr(e.target.value)}
                placeholder="0 = tanpa limit khusus"
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-bold text-berry-800 placeholder:text-pink-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-berry-700 mb-1.5">
              Pilih Ikon / Emoji
            </label>
            <div className="grid grid-cols-7 gap-1.5 bg-berry-50 p-2 rounded-2xl border border-pink-100 max-h-36 overflow-y-auto">
              {EMOJI_LIST.map((em) => {
                const isSelected = em === emoji;
                return (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      setEmoji(em);
                      onPlayPop();
                    }}
                    className={`btn-cute h-9 rounded-xl text-lg flex items-center justify-center transition ${
                      isSelected
                        ? 'bg-pink-300 ring-2 ring-pink-500 scale-105'
                        : 'bg-white hover:bg-pink-100'
                    }`}
                  >
                    {em}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="cat-image-input" className="block text-xs font-bold text-berry-700 mb-1">
              Link Gambar Kategori (Opsional)
            </label>
            <input
              id="cat-image-input"
              type="url"
              maxLength={FIELD_LIMITS.IMAGE_URL_MAX}
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://contoh.com/gambar-kategori.jpg"
              className="w-full px-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-xs font-semibold text-berry-800 placeholder:text-pink-300"
            />
            <p className="text-[11px] font-semibold text-pink-400 mt-1 pl-1">
              Tempel link gambar (https://...) — kosongkan untuk pakai emoji
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-berry-700 mb-1.5">
              Pilih Tema Warna
            </label>
            <div className="flex flex-wrap gap-2.5">
              {COLOR_PALETTES.map((p, idx) => {
                const isSelected = idx === paletteIndex;
                return (
                  <button
                    key={p.name}
                    type="button"
                    title={p.name}
                    onClick={() => {
                      setPaletteIndex(idx);
                      onPlayPop();
                    }}
                    className={`btn-cute w-9 h-9 rounded-full border-2 transition ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-pink-400 scale-110'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ background: p.color, borderColor: '#ffffff' }}
                  />
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-cute w-full py-3 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-bold shadow-pastel hover:brightness-105 disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : '💾 Simpan Kategori'}
          </button>
        </form>
      </div>
    </div>
  );
}

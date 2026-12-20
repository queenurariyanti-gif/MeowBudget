import { ImagePlus, Trash2 } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { getTodayDateString } from '../lib/constants';
import { Category, ParsedNotification } from '../types/finance';

interface QuickParseModalProps {
  open: boolean;
  categories: Category[];
  onClose: () => void;
  onParsed: (data: ParsedNotification) => void;
}

const SAMPLE_ORDERS = [
  {
    label: 'Contoh Skincare',
    text: 'No. Pesanan: 241220SKN9981\nToko: Sociolla Official Shop\nProduk: Azarine Hydrasoothe Sunscreen Gel SPF45 50ml x1\nTotal Pesanan: Rp 69.000\nMetode Pembayaran: SeaBank\nWaktu Pemesanan: 2026-12-20',
  },
  {
    label: 'Contoh Haircare',
    text: 'Rincian Pesanan Shopee\nNo. Pesanan: 241219HRC4421\nL\'Oreal Paris Official\nShampoo Anti Rontok 280ml + Conditioner\nSubtotal Rp105.000, Diskon Voucher -Rp15.000\nTotal Pembayaran: Rp90.000 (COD)',
  },
];

const BARE_ORDER_NUMBER_PATTERN = /^[A-Z0-9-]{8,24}$/i;

function compressImageToBase64(file: File): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const maxSide = 1280;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.84);
        const base64 = compressedUrl.split(',')[1] || '';
        resolve({
          base64,
          mimeType: 'image/jpeg',
          previewUrl: compressedUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function QuickParseModal({
  open,
  categories,
  onClose,
  onParsed,
}: QuickParseModalProps) {
  const [text, setText] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imageMimeType, setImageMimeType] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  const clearImage = () => {
    setImageBase64('');
    setImageMimeType('');
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Pilih file gambar screenshot (PNG/JPG/WebP) ya.');
      return;
    }
    setErrorMsg(null);
    try {
      const compressed = await compressImageToBase64(file);
      setImageBase64(compressed.base64);
      setImageMimeType(compressed.mimeType);
      setPreviewUrl(compressed.previewUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat screenshot.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    const hasImage = imageBase64.length > 0;

    if (!hasImage && !trimmed) {
      setErrorMsg('Upload screenshot Rincian Pesanan Shopee atau tempel teks rinciannya dulu ya.');
      return;
    }

    if (!hasImage && BARE_ORDER_NUMBER_PATTERN.test(trimmed)) {
      setErrorMsg(
        'Nomor pesanan Shopee saja tidak bisa dicek otomatis karena data pesanan bersifat pribadi. Upload screenshot halaman Rincian Pesanan atau copy-paste teks lengkapnya ya!',
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/parse-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          imageBase64: hasImage ? imageBase64 : '',
          imageMimeType: hasImage ? imageMimeType : '',
          categoryNames: categories.map((c) => c.name),
          today: getTodayDateString(),
        }),
      });
      const rawBody = await res.text();
      let data: Partial<ParsedNotification> & { error?: string } = {};
      try {
        data = rawBody ? (JSON.parse(rawBody) as Partial<ParsedNotification> & { error?: string }) : {};
      } catch {
        data = {};
      }
      if (!res.ok || !data.amount) {
        if (res.status === 404) {
          setErrorMsg(
            'Endpoint analisis (/api/parse-notification) tidak ditemukan. Pastikan fungsi /api sudah ikut ter-deploy ya.',
          );
        } else {
          setErrorMsg(
            data.error ||
              'Rincian pesanan belum terbaca jelas. Coba pastikan total pembayaran & nama produk terlihat ya.',
          );
        }
        return;
      }

      onParsed({
        type: data.type === 'income' ? 'income' : 'expense',
        amount: Number(data.amount) || 0,
        platform:
          data.platform === 'seabank' || data.platform === 'gopay' || data.platform === 'cash'
            ? data.platform
            : 'seabank',
        title: String(data.title || 'Pesanan Shopee'),
        store: String(data.store || ''),
        note: String(data.note || ''),
        date: String(data.date || getTodayDateString()),
        categoryName: String(data.categoryName || ''),
      });
      setText('');
      clearImage();
    } catch {
      setErrorMsg('Gagal menghubungi server analisis pesanan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-berry-900/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="animate-pop w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border-2 border-pink-100 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
            <span>⚡</span> Catat Cepat (Shopee / Struk)
          </h3>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="btn-cute w-8 h-8 rounded-full bg-pink-50 text-pink-500 font-bold flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-semibold text-amber-900 leading-relaxed">
          Nomor pesanan Shopee saja <strong>tidak bisa dicek otomatis</strong> karena data pesanan bersifat pribadi. Cara tercepat: <strong>upload screenshot Rincian Pesanan Shopee</strong> (atau tempel teks rinciannya) — produk, toko, total bayar, & kategorinya langsung terisi otomatis!
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {/* Screenshot Upload Area */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            {previewUrl ? (
              <div className="relative rounded-2xl border-2 border-pink-200 bg-berry-50 p-2 flex items-center gap-3">
                <img
                  src={previewUrl}
                  alt="Preview screenshot pesanan"
                  className="w-16 h-20 object-cover rounded-xl border border-pink-100 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-display text-sm font-bold text-berry-700 truncate">
                    Screenshot siap dianalisis!
                  </p>
                  <p className="text-[11px] font-semibold text-pink-400">
                    Bisa langsung tekan tombol di bawah.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={clearImage}
                  title="Hapus screenshot"
                  className="btn-cute w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-500 flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={() => fileInputRef.current?.click()}
                className="btn-cute w-full py-4 px-4 rounded-2xl border-2 border-dashed border-pink-300 bg-pink-50/50 hover:bg-pink-50 text-berry-700 flex flex-col items-center justify-center gap-1.5"
              >
                <div className="w-10 h-10 rounded-2xl bg-white shadow-sm flex items-center justify-center text-pink-500">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <span className="font-display text-sm font-bold">
                  Upload Screenshot Pesanan Shopee / Struk
                </span>
                <span className="text-[11px] font-semibold text-pink-400">
                  Otomatis baca nama produk, toko, harga & kategori
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] font-bold text-pink-300">
            <span className="flex-1 h-px bg-pink-100" />
            <span>atau tempel teks rincian</span>
            <span className="flex-1 h-px bg-pink-100" />
          </div>

          <textarea
            rows={4}
            maxLength={2500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Tempel teks lengkap Rincian Pesanan Shopee / struk belanja di sini..."
            className="w-full px-4 py-3 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-xs sm:text-sm font-semibold text-berry-800 placeholder:text-pink-300 resize-none"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-pink-400 mr-1">Contoh teks:</span>
            {SAMPLE_ORDERS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => setText(sample.text)}
                className="btn-cute px-2.5 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-100 text-[11px] font-bold text-berry-700"
              >
                {sample.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl leading-relaxed">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-cute w-full py-3 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-bold shadow-pastel disabled:opacity-60"
          >
            {loading ? 'Menganalisis pesanan...' : '✨ Analisis & Isi Form Transaksi'}
          </button>
        </form>
      </div>
    </div>
  );
}

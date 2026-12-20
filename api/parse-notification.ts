import { GoogleGenAI } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status(code: number): ApiResponse;
  json(payload: unknown): void;
  setHeader?(name: string, value: string): void;
}

const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const BARE_ORDER_NUMBER_PATTERN = /^[A-Z0-9-]{8,24}$/i;

function parseBody(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

function getUpstreamErrorInfo(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const statusCandidate =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  if (raw.includes('RESOURCE_EXHAUSTED') || statusCandidate === 429) {
    return {
      status: 429,
      message: 'Kuota AI sedang penuh sebentar. Coba lagi dalam beberapa saat ya.',
    };
  }
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    statusCandidate === 401 ||
    statusCandidate === 403
  ) {
    return {
      status: 403,
      message: 'Kunci layanan AI (GEMINI_API_KEY) tidak valid atau belum aktif.',
    };
  }
  if (statusCandidate >= 400 && statusCandidate < 500) {
    return { status: statusCandidate, message: 'Permintaan ke teman AI tidak dapat diproses.' };
  }
  return { status: 500, message: 'Terjadi gangguan sementara saat menghubungi teman AI.' };
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST');
    res.status(405).json({ error: 'Metode request tidak didukung.' });
    return;
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Kunci layanan AI (GEMINI_API_KEY) belum diatur di Environment Variables server.',
      });
      return;
    }

    const body = parseBody(req.body);
    const text = String(body.text ?? '').trim().slice(0, 2500);
    const rawBase64 = String(body.imageBase64 ?? '').trim();
    const rawMime = String(body.imageMimeType ?? '').trim().toLowerCase();
    const today = /^\d{4}-\d{2}-\d{2}$/.test(String(body.today ?? ''))
      ? String(body.today)
      : new Date().toISOString().slice(0, 10);
    const categoryNames = Array.isArray(body.categoryNames)
      ? body.categoryNames
          .map((c) => String(c ?? '').trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 30)
      : [];

    const hasImage = rawBase64.length > 0;
    if (!hasImage && !text) {
      res.status(400).json({
        error: 'Upload screenshot Rincian Pesanan Shopee atau tempel teks rincian pesanannya dulu ya.',
      });
      return;
    }

    if (!hasImage && BARE_ORDER_NUMBER_PATTERN.test(text)) {
      res.status(400).json({
        error:
          'Nomor pesanan Shopee saja tidak bisa dicek otomatis karena data pesanan bersifat pribadi. Upload screenshot Rincian Pesanan Shopee atau copy-paste teks lengkap halaman pesanannya ya!',
      });
      return;
    }

    if (hasImage) {
      if (!ALLOWED_IMAGE_MIME.has(rawMime)) {
        res.status(400).json({ error: 'Format gambar harus PNG, JPG, atau WebP ya.' });
        return;
      }
      if (rawBase64.length > 5_500_000) {
        res.status(413).json({ error: 'Ukuran gambar terlalu besar. Coba pilih screenshot yang lebih kecil ya.' });
        return;
      }
    }

    const categoryHintInstruction =
      categoryNames.length > 0
        ? `Daftar kategori pengeluaran pengguna: ${categoryNames.join(', ')}. Isi field categoryName dengan nama kategori yang paling cocok dari daftar tersebut (persis sama), atau string kosong jika tipe income atau tidak ada yang cocok.`
        : 'Isi field categoryName dengan kata kunci kategori singkat (misal Skincare, Bodycare, Haircare, Pulsa & Kuota, Jajan & Kopi), atau string kosong.';

    const promptText = [
      `Tanggal hari ini: ${today}`,
      categoryHintInstruction,
      text
        ? `\nTeks rincian pesanan / struk:\n${text}`
        : '\nAnalisis gambar screenshot rincian pesanan Shopee / struk / bukti transaksi di atas.',
    ].join('\n');

    const inputPayload = hasImage
      ? [
          {
            type: 'image' as const,
            mime_type: rawMime,
            data: rawBase64,
          },
          {
            type: 'text' as const,
            text: promptText,
          },
        ]
      : promptText;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction: [
        'Kamu adalah analis rincian pesanan Shopee, struk belanja, dan bukti pembayaran Indonesia untuk aplikasi MeowBudget.',
        'Ekstrak data transaksi menjadi JSON yang akurat sesuai skema:',
        '- amount: gunakan TOTAL PESANAN / TOTAL PEMBAYARAN akhir yang benar-benar dibayar (termasuk ongkir dan dikurangi diskon/voucher/koin).',
        '- title: nama produk utama singkat & jelas (maks 60 karakter; jika lebih dari 1 produk, ringkas seperti "Sunscreen SPF50 + 2 item").',
        '- store: nama toko / seller (misal "Sociolla Official Shop", "Tokopedia", "Alfamart").',
        '- platform: pilih "seabank" (SeaBank / transfer bank / kartu / ShopeePay jika tidak ada pilihan lain), "gopay" (GoPay / GoFood / QRIS GoPay), atau "cash" (COD / tunai).',
        '- note: cantumkan detail singkat seperti nomor pesanan (jika terlihat), variasi/ukuran produk, atau potongan voucher (maks 160 karakter).',
        '- date: tanggal transaksi format YYYY-MM-DD (gunakan tanggal hari ini jika tidak tertera).',
        '- type: default "expense", atau "income" jika jelas merupakan dana masuk/refund/gaji.',
        '- categoryName: cocokkan dengan kategori pengguna yang paling relevan.',
      ].join('\n'),
      input: inputPayload,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['expense', 'income'] },
            amount: { type: 'number', description: 'Total pembayaran akhir dalam Rupiah (angka positif bulat).' },
            platform: { type: 'string', enum: ['seabank', 'gopay', 'cash'] },
            title: { type: 'string', description: 'Nama produk atau keperluan singkat maksimal 60 karakter.' },
            store: { type: 'string', description: 'Nama toko atau merchant maksimal 40 karakter.' },
            note: { type: 'string', description: 'Nomor pesanan, variasi, atau catatan singkat maksimal 160 karakter.' },
            date: { type: 'string', description: 'Tanggal format YYYY-MM-DD.' },
            categoryName: { type: 'string', description: 'Nama kategori paling cocok dari daftar pengguna.' },
          },
          required: ['type', 'amount', 'platform', 'title', 'store', 'note', 'date', 'categoryName'],
        },
      },
    });

    const rawJson = (interaction.output_text ?? '').trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Tidak berhasil membaca rincian pesanan. Pastikan gambar atau teksnya jelas ya.' });
      return;
    }

    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const type = parsed.type === 'income' ? 'income' : 'expense';
    const platform =
      parsed.platform === 'seabank' || parsed.platform === 'gopay' || parsed.platform === 'cash'
        ? parsed.platform
        : 'seabank';
    const amount = Math.max(0, Math.round(Number(parsed.amount) || 0));
    const dateVal = /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date ?? ''))
      ? String(parsed.date)
      : today;

    res.status(200).json({
      type,
      amount,
      platform,
      title: String(parsed.title ?? '').trim().slice(0, 80),
      store: String(parsed.store ?? '').trim().slice(0, 50),
      note: String(parsed.note ?? '').trim().slice(0, 180),
      date: dateVal,
      categoryName: String(parsed.categoryName ?? '').trim().slice(0, 40),
    });
  } catch (err) {
    const { status, message } = getUpstreamErrorInfo(err);
    console.error('[api/parse-notification] error:', err);
    res.status(status).json({ error: message });
  }
}

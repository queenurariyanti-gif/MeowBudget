import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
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
      message: 'Koneksi layanan AI perlu diperiksa di Settings > Secrets.',
    };
  }
  if (statusCandidate >= 400 && statusCandidate < 500) {
    return { status: statusCandidate, message: 'Permintaan ke teman AI tidak dapat diproses.' };
  }
  return { status: 500, message: 'Terjadi gangguan sementara saat menghubungi teman AI.' };
}

const app = express();
app.use(express.json({ limit: '8mb' }));

app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Kunci layanan AI belum tersedia. Silakan cek pengaturan Secrets.',
      });
      return;
    }

    const body = req.body as {
      message?: unknown;
      history?: unknown;
      contextSummary?: unknown;
    };
    const message = String(body?.message ?? '').trim().slice(0, 1200);
    if (!message) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    const contextSummary = String(body?.contextSummary ?? '').trim().slice(0, 4000);
    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const safeHistory: ChatHistoryItem[] = rawHistory
      .slice(-12)
      .map((item) => {
        const entry = item as { role?: unknown; text?: unknown };
        const role: 'user' | 'model' = entry?.role === 'model' ? 'model' : 'user';
        const text = String(entry?.text ?? '').trim().slice(0, 1500);
        return { role, text };
      })
      .filter((item) => item.text.length > 0);

    const systemInstruction = [
      'Kamu adalah MeowBot, teman diskusi keuangan pribadi di dalam aplikasi MeowBudget.',
      'Gaya bicara: bahasa Indonesia santai, hangat, suportif, tidak menghakimi, ringkas dan mudah dibaca (gunakan poin pendek bila perlu).',
      'Boleh sesekali memakai sapaan atau emoji kucing yang manis (maksimal 1-2 emoji per paragraf), tetap fokus memberi insight keuangan yang nyata dan praktis.',
      'Gunakan angka dan konteks keuangan pengguna di bawah ini secara akurat. Jangan mengarang transaksi yang tidak ada di ringkasan.',
      'Jika pengguna bertanya soal integrasi otomatis SeaBank/GoPay atau cek nomor pesanan Shopee otomatis, jelaskan dengan jujur bahwa akun pribadi SeaBank/GoPay dan data pesanan Shopee bersifat pribadi sehingga tidak membuka API publik. Arahkan ke fitur Catat Cepat (⚡ Cepat) dengan upload screenshot Rincian Pesanan Shopee atau copy-paste teks lengkap rincian pesanan.',
      'Hindari menyarankan produk investasi berisiko tinggi secara pasti; ingatkan secara ringan bahwa kamu adalah teman diskusi pencatatan keuangan.',
      contextSummary ? `\n=== RINGKASAN KEUANGAN PENGGUNA ===\n${contextSummary}` : '',
    ].join('\n');

    const inputSteps = [
      ...safeHistory.map((item) =>
        item.role === 'user'
          ? {
              type: 'user_input' as const,
              content: [{ type: 'text' as const, text: item.text }],
            }
          : {
              type: 'model_output' as const,
              content: [{ type: 'text' as const, text: item.text }],
            },
      ),
      {
        type: 'user_input' as const,
        content: [{ type: 'text' as const, text: message }],
      },
    ];

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputSteps,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = (interaction.output_text ?? '').trim();
    if (!reply) {
      res.status(502).json({ error: 'Teman AI belum memberikan balasan. Coba kirim ulang ya.' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    const { status, message } = getUpstreamErrorInfo(err);
    console.error('[api/chat] error:', err);
    res.status(status).json({ error: message });
  }
});

const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const BARE_ORDER_NUMBER_PATTERN = /^[A-Z0-9-]{8,24}$/i;

app.post('/api/parse-notification', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Kunci layanan AI belum tersedia. Silakan cek pengaturan Secrets.',
      });
      return;
    }

    const body = req.body as {
      text?: unknown;
      imageBase64?: unknown;
      imageMimeType?: unknown;
      categoryNames?: unknown;
      today?: unknown;
    };

    const text = String(body?.text ?? '').trim().slice(0, 2500);
    const rawBase64 = String(body?.imageBase64 ?? '').trim();
    const rawMime = String(body?.imageMimeType ?? '').trim().toLowerCase();
    const today = /^\d{4}-\d{2}-\d{2}$/.test(String(body?.today ?? ''))
      ? String(body.today)
      : new Date().toISOString().slice(0, 10);
    const categoryNames = Array.isArray(body?.categoryNames)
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
      if (rawBase64.length > 6_500_000) {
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
      text ? `\nTeks rincian pesanan / struk:\n${text}` : '\nAnalisis gambar screenshot rincian pesanan Shopee / struk / bukti transaksi di atas.',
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

    res.json({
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
});

async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MeowBudget server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

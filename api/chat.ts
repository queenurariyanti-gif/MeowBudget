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

interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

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
    const message = String(body.message ?? '').trim().slice(0, 1200);
    if (!message) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    const contextSummary = String(body.contextSummary ?? '').trim().slice(0, 4000);
    const rawHistory = Array.isArray(body.history) ? body.history : [];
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

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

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

    res.status(200).json({ reply });
  } catch (err) {
    const { status, message } = getUpstreamErrorInfo(err);
    console.error('[api/chat] error:', err);
    res.status(status).json({ error: message });
  }
}

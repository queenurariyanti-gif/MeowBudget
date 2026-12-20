import { Category, ColorPalette, InitialBalances, PaymentPlatform, PlatformMeta, RoutineItem, SavingEntry, SavingGoal, Transaction } from '../types/finance';

// Verbatim validation bounds synchronized with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  UID_MAX: 128,
  EMAIL_MAX: 254,
  DISPLAY_NAME_MAX: 100,
  CATEGORY_NAME_MAX: 30,
  CATEGORY_EMOJI_MAX: 16,
  CATEGORY_DESC_MAX: 70,
  TX_TITLE_MAX: 80,
  TX_STORE_MAX: 50,
  TX_NOTE_MAX: 180,
  SAVING_TITLE_MAX: 60,
  SAVING_NOTE_MAX: 140,
  SAVING_ENTRY_NOTE_MAX: 120,
  IMAGE_URL_MAX: 500,
  MAX_MONEY: 1_000_000_000_000,
  MAX_SORT_ORDER: 10_000,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  CATEGORY_ID_PATTERN: /^[a-zA-Z0-9_-]*$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  MONTH_KEY_PATTERN: /^\d{4}-\d{2}$/,
  IMAGE_URL_PATTERN: /^(|https?:\/\/.+)$/i,
} as const;

export const PAYMENT_PLATFORMS: PlatformMeta[] = [
  {
    id: 'seabank',
    label: 'SeaBank',
    emoji: '🧡',
    color: '#f97316',
    bg: '#fff7ed',
    border: '#fed7aa',
    text: '#c2410c',
  },
  {
    id: 'gopay',
    label: 'GoPay',
    emoji: '💙',
    color: '#0ea5e9',
    bg: '#f0f9ff',
    border: '#bae6fd',
    text: '#0369a1',
  },
  {
    id: 'cash',
    label: 'Cash',
    emoji: '💵',
    color: '#10b981',
    bg: '#ecfdf5',
    border: '#a7f3d0',
    text: '#047857',
  },
];

export function normalizePlatform(val?: string | null): PaymentPlatform {
  if (val === 'seabank' || val === 'gopay' || val === 'cash') return val;
  return 'cash';
}

export function getPlatformMeta(val?: string | null): PlatformMeta {
  const id = normalizePlatform(val);
  return PAYMENT_PLATFORMS.find((p) => p.id === id) || PAYMENT_PLATFORMS[2];
}

export function sanitizeImageUrl(url?: string | null): string {
  const trimmed = String(url ?? '').trim().slice(0, FIELD_LIMITS.IMAGE_URL_MAX);
  if (!trimmed) return '';
  return /^https?:\/\/.+/i.test(trimmed) ? trimmed : '';
}

export const DEFAULT_MONTHLY_BUDGET = 1_500_000;

export const DEFAULT_INITIAL_BALANCES: InitialBalances = {
  seabank: 0,
  gopay: 0,
  cash: 0,
};

export function sanitizeInitialBalances(raw?: Partial<InitialBalances> | null): InitialBalances {
  const clampBal = (val: unknown) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    return Math.min(FIELD_LIMITS.MAX_MONEY, Math.max(0, Math.round(n)));
  };
  return {
    seabank: clampBal(raw?.seabank),
    gopay: clampBal(raw?.gopay),
    cash: clampBal(raw?.cash),
  };
}

export interface WalletBalanceSummary {
  startBal: number;
  income: number;
  expense: number;
  savedOut: number;
  savedIn: number;
  balance: number;
}

export function computeWalletBalances(
  initialBalances: InitialBalances,
  allTransactions: Transaction[],
  savingEntries: SavingEntry[],
): Record<PaymentPlatform, WalletBalanceSummary> {
  const result = {} as Record<PaymentPlatform, WalletBalanceSummary>;
  for (const p of PAYMENT_PLATFORMS) {
    const startBal = Number(initialBalances[p.id] || 0);
    const pTxs = allTransactions.filter((t) => normalizePlatform(t.platform) === p.id);
    const income = pTxs
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = pTxs
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + Number(t.amount || 0), 0);

    const pEntries = savingEntries.filter((e) => normalizePlatform(e.platform) === p.id);
    const savedOut = pEntries
      .filter((e) => e.action === 'deposit')
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const savedIn = pEntries
      .filter((e) => e.action === 'withdraw')
      .reduce((s, e) => s + Number(e.amount || 0), 0);

    result[p.id] = {
      startBal,
      income,
      expense,
      savedOut,
      savedIn,
      balance: startBal + income - expense - savedOut + savedIn,
    };
  }
  return result;
}

export interface CatGrowthStage {
  level: number;
  name: string;
  subtitle: string;
  badgeEmoji: string;
}

export function getCatGrowthStage(percent: number): CatGrowthStage {
  if (percent >= 100) {
    return {
      level: 6,
      name: 'Kucing Legenda Mewah',
      subtitle: 'Target tercapai! Tabunganmu bersinar banget ✨',
      badgeEmoji: '👑',
    };
  }
  if (percent >= 80) {
    return {
      level: 5,
      name: 'Kucing Bangsawan Gemoy',
      subtitle: 'Tinggal selangkah lagi menuju target!',
      badgeEmoji: '🌟',
    };
  }
  if (percent >= 60) {
    return {
      level: 4,
      name: 'Kucing Dewasa Stylish',
      subtitle: 'Makin besar, sehat, dan makin rajin nabung!',
      badgeEmoji: '🎀',
    };
  }
  if (percent >= 40) {
    return {
      level: 3,
      name: 'Kucing Remaja Ceria',
      subtitle: 'Udah mulai lincah nih, semangat terus ya!',
      badgeEmoji: '🐾',
    };
  }
  if (percent >= 20) {
    return {
      level: 2,
      name: 'Kitten Penasaran',
      subtitle: 'Mulai tumbuh nih, yuk rajin isi celengan!',
      badgeEmoji: '🐱',
    };
  }
  return {
    level: 1,
    name: 'Baby Kitten Tidur',
    subtitle: 'Yuk nabung sedikit demi sedikit biar aku cepat besar!',
    badgeEmoji: '🍼',
  };
}

export const SAVING_FREE_MILESTONES = [100_000, 300_000, 1_000_000, 3_000_000, 5_000_000];

export function formatCompactRupiah(num: number): string {
  const val = Math.max(0, Math.round(Number(num) || 0));
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}rb`;
  return String(val);
}

export interface SavingProgressInfo {
  hasTarget: boolean;
  percent: number;
  displayPercent: number | null;
  nextMilestone: number | null;
  jarLabel: string;
}

export function computeSavingProgress(currentAmount: number, targetAmount: number): SavingProgressInfo {
  const cur = Math.max(0, Number(currentAmount) || 0);
  const tgt = Math.max(0, Number(targetAmount) || 0);

  if (tgt > 0) {
    const pct = Math.min(100, (cur / tgt) * 100);
    return {
      hasTarget: true,
      percent: pct,
      displayPercent: Math.round(pct),
      nextMilestone: null,
      jarLabel: `${Math.round(pct)}%`,
    };
  }

  // Open-ended / targetless saving: smooth milestone ladder so every deposit feels rewarding
  if (cur <= 0) {
    return {
      hasTarget: false,
      percent: 0,
      displayPercent: null,
      nextMilestone: SAVING_FREE_MILESTONES[0],
      jarLabel: 'Rp 0',
    };
  }

  const ladder = [0, ...SAVING_FREE_MILESTONES];
  let stageIdx = ladder.length - 1;
  for (let i = 0; i < ladder.length - 1; i += 1) {
    if (cur < ladder[i + 1]) {
      stageIdx = i;
      break;
    }
  }

  if (stageIdx >= ladder.length - 1) {
    return {
      hasTarget: false,
      percent: 100,
      displayPercent: null,
      nextMilestone: null,
      jarLabel: formatCompactRupiah(cur),
    };
  }

  const prev = ladder[stageIdx];
  const next = ladder[stageIdx + 1];
  const frac = (cur - prev) / (next - prev);
  const percent = Math.min(100, Math.max(4, stageIdx * 20 + frac * 20));
  return {
    hasTarget: false,
    percent,
    displayPercent: null,
    nextMilestone: next,
    jarLabel: formatCompactRupiah(cur),
  };
}

export function buildAiFinancialContext(params: {
  selectedMonth: string;
  monthlyBudget: number;
  initialBalances: InitialBalances;
  initialSavingBalance?: number;
  categories: Category[];
  allTransactions: Transaction[];
  routineItems: RoutineItem[];
  savingGoals: SavingGoal[];
  savingEntries?: SavingEntry[];
}): string {
  const {
    selectedMonth,
    monthlyBudget,
    initialBalances,
    initialSavingBalance = 0,
    categories,
    allTransactions,
    routineItems,
    savingGoals,
    savingEntries = [],
  } = params;

  const monthTxs = allTransactions.filter((t) => t.monthKey === selectedMonth);
  const monthExpense = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const monthIncome = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  const catLines = categories
    .map((cat) => {
      const spent = monthTxs
        .filter((t) => t.type === 'expense' && t.categoryId === cat.id)
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      if (spent === 0 && cat.limit === 0) return null;
      return `- ${cat.name}: ${formatRupiah(spent)}${cat.limit > 0 ? ` / limit ${formatRupiah(cat.limit)}` : ''}`;
    })
    .filter(Boolean);

  const wallets = computeWalletBalances(initialBalances, allTransactions, savingEntries);
  const walletLines = PAYMENT_PLATFORMS.map((p) => {
    const w = wallets[p.id];
    const transferNote =
      w.savedOut > 0 || w.savedIn > 0
        ? `, transfer ke tabungan ${formatRupiah(w.savedOut)}, tarik dari tabungan ${formatRupiah(w.savedIn)}`
        : '';
    return `- ${p.label}: saldo ${formatRupiah(w.balance)} (saldo awal ${formatRupiah(w.startBal)}${transferNote})`;
  });

  const last6Months: string[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    last6Months.push(shiftMonth(selectedMonth, -i));
  }
  const historyLines = last6Months.map((mk) => {
    const mTxs = allTransactions.filter((t) => t.monthKey === mk);
    const exp = mTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const inc = mTxs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    return `- ${formatMonthLabel(mk)}: masuk ${formatRupiah(inc)}, keluar ${formatRupiah(exp)}, selisih ${formatRupiah(inc - exp)}`;
  });

  const routineTotal = routineItems.reduce((s, r) => s + Number(r.defaultAmount || 0), 0);
  const goalSavingTotal = savingGoals.reduce((s, g) => s + Number(g.currentAmount || 0), 0);
  const savingTotal = Math.max(0, Number(initialSavingBalance || 0)) + goalSavingTotal;
  const savingLines = savingGoals.map((g) => {
    if (g.targetAmount > 0) {
      const pct = Math.round((g.currentAmount / g.targetAmount) * 100);
      return `- ${g.title}: ${formatRupiah(g.currentAmount)} / ${formatRupiah(g.targetAmount)} (${pct}%)`;
    }
    return `- ${g.title}: ${formatRupiah(g.currentAmount)} (nabung bebas tanpa target)`;
  });

  return [
    `Bulan aktif: ${formatMonthLabel(selectedMonth)}`,
    `Limit pengeluaran bulanan: ${formatRupiah(monthlyBudget)}`,
    `Total pengeluaran bulan ini: ${formatRupiah(monthExpense)}`,
    `Total pemasukan bulan ini: ${formatRupiah(monthIncome)}`,
    `Selisih bersih bulan ini: ${formatRupiah(monthIncome - monthExpense)}`,
    `Jumlah transaksi bulan ini: ${monthTxs.length}`,
    '',
    'Pengeluaran per kategori bulan ini:',
    ...(catLines.length > 0 ? catLines : ['- Belum ada pengeluaran']),
    '',
    'Saldo dompet saat ini:',
    ...walletLines,
    '',
    'Perbandingan 6 bulan terakhir:',
    ...historyLines,
    '',
    `Keperluan rutin tersimpan: ${routineItems.length} item (estimasi total ${formatRupiah(routineTotal)})`,
    `Tabungan (Total): ${formatRupiah(savingTotal)} (saldo awal tabungan ${formatRupiah(initialSavingBalance)}, celengan ${formatRupiah(goalSavingTotal)} dari ${savingGoals.length} celengan)`,
    ...(savingLines.length > 0 ? savingLines : []),
  ].join('\n');
}

export const EMOJI_LIST: string[] = [
  '🧴', '🛁', '💇‍♀️', '📱', '💄', '💅', '🪞',
  '🧼', '🪥', '🌸', '🎀', '🛍️', '👗', '👟',
  '👜', '💍', '🧋', '☕', '🍰', '🍱', '🍜',
  '🐱', '🐾', '🐟', '💡', '🏠', '🚗', '💊',
  '📚', '🎧', '🎬', '💳', '✨', '🎁', '💗',
];

export const COLOR_PALETTES: ColorPalette[] = [
  { name: 'Pink Sakura', color: '#ec4899', bg: '#fce7f3', border: '#fbcfe8', text: '#be185d' },
  { name: 'Rose Blush', color: '#f43f5e', bg: '#ffe4e6', border: '#fecdd3', text: '#be123c' },
  { name: 'Lavender', color: '#a855f7', bg: '#f3e8ff', border: '#e9d5ff', text: '#7e22ce' },
  { name: 'Orchid Pink', color: '#d946ef', bg: '#fae8ff', border: '#f5d0fe', text: '#a21caf' },
  { name: 'Peach Berry', color: '#fb7185', bg: '#fff1f2', border: '#fecdd3', text: '#e11d48' },
  { name: 'Cotton Blue', color: '#60a5fa', bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8' },
  { name: 'Mint Pastel', color: '#34d399', bg: '#ecfdf5', border: '#a7f3d0', text: '#047857' },
  { name: 'Honey Cream', color: '#f59e0b', bg: '#fffbeb', border: '#fde68a', text: '#b45309' },
];

export const QUICK_SUGGESTIONS: Record<string, string[]> = {
  skincare: ['Facial Wash', 'Toner Hydrating', 'Serum Niacinamide', 'Moisturizer', 'Sunscreen SPF 50', 'Sheet Mask', 'Micellar Water', 'Lip Balm'],
  bodycare: ['Body Wash', 'Body Lotion', 'Body Scrub', 'Body Serum', 'Deodorant', 'Parfum / Body Mist', 'Hand Cream'],
  haircare: ['Shampoo', 'Conditioner', 'Hair Mask', 'Hair Tonic', 'Vitamin Rambut', 'Hair Oil / Serum', 'Dry Shampoo'],
  pulsa: ['Paket Kuota Internet', 'Pulsa Reguler', 'Token Listrik', 'Tagihan WiFi', 'Langganan Musik/Film', 'Top-up E-Wallet'],
  jajan: ['Es Kopi Susu', 'Boba / Matcha', 'Dessert / Kue', 'Makan Siang', 'Snack / Cemilan'],
  cat: ['Makanan Kucing', 'Pasir Kucing', 'Snack Anabul', 'Vitamin / Grooming'],
  default: ['Kebutuhan Harian', 'Promo Tanggal Kembar', 'Refill Bulanan', 'Lainnya'],
};

export const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function getPaletteByIndex(index: number): ColorPalette {
  const safe = Number.isInteger(index) && index >= 0 && index < COLOR_PALETTES.length ? index : 0;
  return COLOR_PALETTES[safe];
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function makeDateInCurrentMonth(day: number): string {
  const now = new Date();
  const maxDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), maxDay);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-${String(safeDay).padStart(2, '0')}`;
}

export function formatRupiah(num: number): string {
  const value = Math.round(Number(num) || 0);
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return value < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return `${MONTH_NAMES[(month || 1) - 1]} ${year}`;
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split('-').map(Number);
  const dateObj = new Date(year, (month - 1) + delta, 1);
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatDateReadable(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const dateObj = new Date(y, m - 1, d);
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return `${days[dateObj.getDay()]}, ${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

export const INTERVAL_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 1, label: 'Tiap 1 bulan' },
  { value: 2, label: 'Tiap 2 bulan' },
  { value: 3, label: 'Tiap 3 bulan' },
  { value: 6, label: 'Tiap 6 bulan' },
  { value: 12, label: 'Tiap 1 tahun' },
];

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return 'Belum pernah';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  return `${d} ${MONTH_NAMES[(m || 1) - 1]?.slice(0, 3) || ''} ${y}`;
}

export function generateId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'id';
  return `${cleanPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getQuickSuggestionsForCategory(categoryName: string): string[] {
  const nameLow = (categoryName || '').toLowerCase();
  if (nameLow.includes('skin') || nameLow.includes('wajah')) return QUICK_SUGGESTIONS.skincare;
  if (nameLow.includes('body') || nameLow.includes('badan') || nameLow.includes('parfum')) return QUICK_SUGGESTIONS.bodycare;
  if (nameLow.includes('hair') || nameLow.includes('rambut')) return QUICK_SUGGESTIONS.haircare;
  if (nameLow.includes('pulsa') || nameLow.includes('kuota') || nameLow.includes('internet') || nameLow.includes('listrik')) return QUICK_SUGGESTIONS.pulsa;
  if (nameLow.includes('jajan') || nameLow.includes('kopi') || nameLow.includes('makan') || nameLow.includes('minum')) return QUICK_SUGGESTIONS.jajan;
  if (nameLow.includes('kucing') || nameLow.includes('anabul') || nameLow.includes('pet')) return QUICK_SUGGESTIONS.cat;
  return QUICK_SUGGESTIONS.default;
}

export function getDefaultCategories(ownerId: string): Category[] {
  return [
    {
      id: 'cat_skincare',
      ownerId,
      name: 'Skincare',
      emoji: '🧴',
      desc: 'Cleanser, serum, moisturizer, sunscreen',
      limit: 450000,
      paletteIndex: 0,
      sortOrder: 0,
    },
    {
      id: 'cat_bodycare',
      ownerId,
      name: 'Bodycare',
      emoji: '🛁',
      desc: 'Sabun, lotion, scrub, deodorant, parfum',
      limit: 250000,
      paletteIndex: 1,
      sortOrder: 1,
    },
    {
      id: 'cat_haircare',
      ownerId,
      name: 'Haircare',
      emoji: '💇‍♀️',
      desc: 'Shampoo, conditioner, tonic, vitamin rambut',
      limit: 200000,
      paletteIndex: 2,
      sortOrder: 2,
    },
    {
      id: 'cat_pulsa',
      ownerId,
      name: 'Pulsa & Kuota',
      emoji: '📱',
      desc: 'Paket data, pulsa, listrik, langganan app',
      limit: 150000,
      paletteIndex: 3,
      sortOrder: 3,
    },
    {
      id: 'cat_jajan',
      ownerId,
      name: 'Jajan & Kopi',
      emoji: '🧋',
      desc: 'Kopi susu, matcha, boba, cemilan',
      limit: 250000,
      paletteIndex: 4,
      sortOrder: 4,
    },
    {
      id: 'cat_anabul',
      ownerId,
      name: 'Kebutuhan Lain',
      emoji: '🐾',
      desc: 'Anabul, alat tulis, keperluan harian',
      limit: 200000,
      paletteIndex: 7,
      sortOrder: 5,
    },
  ];
}

export function getDefaultTransactions(ownerId: string): Transaction[] {
  const today = new Date().getDate();
  const make = (day: number) => makeDateInCurrentMonth(day);
  const items: Array<Omit<Transaction, 'monthKey'>> = [
    {
      id: 'tx_demo_1',
      ownerId,
      type: 'income',
      title: 'Uang Bulanan / Gaji',
      amount: 2000000,
      categoryId: '',
      date: make(1),
      store: 'Transfer Bank',
      note: 'Alokasi dana skincare, pulsa, dan kebutuhan bulanan',
      platform: 'seabank',
      imageUrl: '',
    },
    {
      id: 'tx_demo_2',
      ownerId,
      type: 'expense',
      title: 'Sunscreen SPF 50+ PA++++',
      amount: 89000,
      categoryId: 'cat_skincare',
      date: make(Math.max(2, today - 5)),
      store: 'Shopee Mall',
      note: 'Ukuran 50ml, formula ringan untuk kulit kombinasi',
      platform: 'seabank',
      imageUrl: '',
    },
    {
      id: 'tx_demo_3',
      ownerId,
      type: 'expense',
      title: 'Serum Niacinamide 5%',
      amount: 112000,
      categoryId: 'cat_skincare',
      date: make(Math.max(2, today - 4)),
      store: 'Sociolla',
      note: 'Refill botol 30ml - promo diskon akhir bulan',
      platform: 'gopay',
      imageUrl: '',
    },
    {
      id: 'tx_demo_4',
      ownerId,
      type: 'expense',
      title: 'Body Lotion Brightening',
      amount: 68000,
      categoryId: 'cat_bodycare',
      date: make(Math.max(2, today - 3)),
      store: 'Indomaret / Alfamart',
      note: 'Varian sakura pink 300ml',
      platform: 'cash',
      imageUrl: '',
    },
    {
      id: 'tx_demo_5',
      ownerId,
      type: 'expense',
      title: 'Shampoo Anti Rontok & Hair Tonic',
      amount: 95000,
      categoryId: 'cat_haircare',
      date: make(Math.max(2, today - 2)),
      store: 'Tokopedia',
      note: 'Paket bundling hemat 2 pcs',
      platform: 'gopay',
      imageUrl: '',
    },
    {
      id: 'tx_demo_6',
      ownerId,
      type: 'expense',
      title: 'Paket Kuota Bulanan 35GB',
      amount: 75000,
      categoryId: 'cat_pulsa',
      date: make(Math.max(2, today - 1)),
      store: 'MyTelkomsel / Provider',
      note: 'Masa aktif 30 hari',
      platform: 'gopay',
      imageUrl: '',
    },
    {
      id: 'tx_demo_7',
      ownerId,
      type: 'expense',
      title: 'Strawberry Matcha Latte',
      amount: 28000,
      categoryId: 'cat_jajan',
      date: make(today),
      store: 'Kafe Lokal',
      note: 'Reward habis rapi-rapi catatan keuangan',
      platform: 'cash',
      imageUrl: '',
    },
  ];

  return items.map((tx) => ({
    ...tx,
    monthKey: tx.date.slice(0, 7),
  }));
}

export function getDefaultRoutineItems(ownerId: string): RoutineItem[] {
  return [
    {
      id: 'rtn_sunscreen',
      ownerId,
      title: 'Sunscreen SPF 50+ PA++++',
      defaultAmount: 89000,
      categoryId: 'cat_skincare',
      store: 'Shopee Mall',
      note: 'Ukuran 50ml, formula ringan untuk kulit kombinasi',
      intervalMonths: 2,
      lastPurchasedDate: '',
      platform: 'seabank',
      imageUrl: '',
    },
    {
      id: 'rtn_serum',
      ownerId,
      title: 'Serum Niacinamide 5%',
      defaultAmount: 112000,
      categoryId: 'cat_skincare',
      store: 'Sociolla',
      note: 'Refill botol 30ml',
      intervalMonths: 2,
      lastPurchasedDate: '',
      platform: 'gopay',
      imageUrl: '',
    },
    {
      id: 'rtn_lotion',
      ownerId,
      title: 'Body Lotion Brightening',
      defaultAmount: 68000,
      categoryId: 'cat_bodycare',
      store: 'Indomaret / Alfamart',
      note: 'Varian sakura pink 300ml',
      intervalMonths: 1,
      lastPurchasedDate: '',
      platform: 'cash',
      imageUrl: '',
    },
    {
      id: 'rtn_shampoo',
      ownerId,
      title: 'Shampoo Anti Rontok & Hair Tonic',
      defaultAmount: 95000,
      categoryId: 'cat_haircare',
      store: 'Tokopedia',
      note: 'Paket bundling hemat 2 pcs',
      intervalMonths: 2,
      lastPurchasedDate: '',
      platform: 'gopay',
      imageUrl: '',
    },
    {
      id: 'rtn_kuota',
      ownerId,
      title: 'Paket Kuota Bulanan 35GB',
      defaultAmount: 75000,
      categoryId: 'cat_pulsa',
      store: 'MyTelkomsel / Provider',
      note: 'Masa aktif 30 hari',
      intervalMonths: 1,
      lastPurchasedDate: '',
      platform: 'gopay',
      imageUrl: '',
    },
  ];
}

export function buildMonthlyReportText(
  monthKey: string,
  monthlyBudget: number,
  categories: Category[],
  transactions: Transaction[],
): string {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const totalExpense = expenses.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const remaining = monthlyBudget - totalExpense;

  let text = `🐾 *REKAP MEOWBUDGET - ${formatMonthLabel(monthKey).toUpperCase()}* 🎀\n`;
  text += `--------------------------------\n`;
  text += `🎯 Limit Budget: ${formatRupiah(monthlyBudget)}\n`;
  text += `💸 Total Pengeluaran: ${formatRupiah(totalExpense)}\n`;
  text += `💰 Pemasukan Dicatat: ${formatRupiah(totalIncome)}\n`;
  text += `✨ Sisa Budget: ${formatRupiah(remaining)}\n\n`;
  text += `🗂️ *Rincian per Kategori:*\n`;

  categories.forEach((cat) => {
    const catItems = expenses.filter((t) => t.categoryId === cat.id);
    if (catItems.length === 0) return;
    const catSum = catItems.reduce((s, t) => s + Number(t.amount || 0), 0);
    text += `\n${cat.emoji} *${cat.name}*: ${formatRupiah(catSum)} (${catItems.length} item)\n`;
    catItems.forEach((item) => {
      const storeText = item.store ? ` [${item.store}]` : '';
      const platMeta = getPlatformMeta(item.platform);
      text += `  • ${item.title}${storeText} (${platMeta.label}) - ${formatRupiah(item.amount)}\n`;
    });
  });

  if (expenses.length === 0) {
    text += `(Belum ada pengeluaran bulan ini)\n`;
  }
  return text;
}

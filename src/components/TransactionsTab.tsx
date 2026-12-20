import {
  formatDateReadable,
  formatRupiah,
  getPaletteByIndex,
  getPlatformMeta,
  normalizePlatform,
  PAYMENT_PLATFORMS,
} from '../lib/constants';
import { Category, PaymentPlatform, Transaction } from '../types/finance';
import { TransactionRow } from './TransactionRow';

interface TransactionsTabProps {
  categories: Category[];
  transactions: Transaction[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  typeFilter: 'all' | 'expense' | 'income';
  onTypeFilterChange: (t: 'all' | 'expense' | 'income') => void;
  platformFilter: 'all' | PaymentPlatform;
  onPlatformFilterChange: (p: 'all' | PaymentPlatform) => void;
  categoryFilter: string;
  onCategoryFilterChange: (catId: string) => void;
  onCopyReport: () => void;
  onEditTransaction: (tx: Transaction) => void;
}

export function TransactionsTab({
  categories,
  transactions,
  searchQuery,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  platformFilter,
  onPlatformFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  onCopyReport,
  onEditTransaction,
}: TransactionsTabProps) {
  const query = searchQuery.trim().toLowerCase();
  const filtered = transactions.filter((tx) => {
    if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
    if (platformFilter !== 'all' && normalizePlatform(tx.platform) !== platformFilter) return false;
    if (categoryFilter !== 'all') {
      if (tx.type === 'income') return false;
      if (tx.categoryId !== categoryFilter) return false;
    }
    if (query) {
      const cat = categories.find((c) => c.id === tx.categoryId);
      const plat = getPlatformMeta(tx.platform);
      const haystack = `${tx.title} ${tx.store || ''} ${tx.note || ''} ${cat?.name || ''} ${plat.label}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const filterExpenseTotal = filtered.reduce(
    (sum, tx) => sum + (tx.type === 'income' ? 0 : Number(tx.amount || 0)),
    0,
  );
  const filterIncomeTotal = filtered.reduce(
    (sum, tx) => sum + (tx.type === 'income' ? Number(tx.amount || 0) : 0),
    0,
  );

  const groups: Record<string, Transaction[]> = {};
  filtered.forEach((tx) => {
    const d = tx.date || 'Lainnya';
    if (!groups[d]) groups[d] = [];
    groups[d].push(tx);
  });
  const sortedDates = Object.keys(groups).sort((a, b) => b.localeCompare(a));

  return (
    <section className="space-y-4">
      <div className="glass-card rounded-3xl p-4 sm:p-5 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
              <span>📝</span> Daftar Pengeluaran & Pemasukan Rinci
            </h2>
            <p className="text-xs sm:text-sm text-pink-500 font-semibold">
              Filter berdasarkan kategori skincare, bodycare, haircare, pulsa, atau cari merk barang
            </p>
          </div>
          <button
            type="button"
            onClick={onCopyReport}
            className="btn-cute px-3.5 py-2 rounded-2xl bg-pink-100 hover:bg-pink-200 text-berry-700 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>📋</span> Salin Rekap Bulan
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pink-400">🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari sunscreen, shampoo, kuota, toko..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-semibold text-berry-800 placeholder:text-pink-300 transition"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={typeFilter}
              onChange={(e) => onTypeFilterChange(e.target.value as 'all' | 'expense' | 'income')}
              className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-bold text-berry-700"
            >
              <option value="all">Semua Tipe</option>
              <option value="expense">💸 Pengeluaran</option>
              <option value="income">💰 Pemasukan</option>
            </select>
            <select
              value={platformFilter}
              onChange={(e) => onPlatformFilterChange(e.target.value as 'all' | PaymentPlatform)}
              className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-2xl bg-berry-50 border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-bold text-berry-700"
            >
              <option value="all">Semua Platform</option>
              {PAYMENT_PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.emoji} {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => onCategoryFilterChange('all')}
            className={`btn-cute shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border-2 transition ${
              categoryFilter === 'all'
                ? 'bg-pink-400 text-white border-pink-400 shadow-sm'
                : 'bg-white text-pink-500 border-pink-100 hover:bg-pink-50'
            }`}
          >
            ✨ Semua
          </button>
          {categories.map((cat) => {
            const active = categoryFilter === cat.id;
            const pal = getPaletteByIndex(cat.paletteIndex);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryFilterChange(cat.id)}
                className="btn-cute shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border-2 transition"
                style={
                  active
                    ? { background: pal.color, borderColor: pal.color, color: '#ffffff' }
                    : { background: '#ffffff', borderColor: pal.border, color: pal.text }
                }
              >
                {cat.emoji} {cat.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-xs font-bold text-pink-500 bg-pink-50/80 px-3.5 py-2 rounded-xl border border-pink-100">
          <span>Menampilkan {filtered.length} catatan</span>
          <span className="text-berry-700">
            {typeFilter === 'income'
              ? `Total Masuk: ${formatRupiah(filterIncomeTotal)}`
              : `Total Keluar: ${formatRupiah(filterExpenseTotal)}`}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center space-y-2 shadow-soft">
            <div className="text-5xl">🔍</div>
            <p className="font-display font-bold text-berry-700">Tidak ada catatan yang cocok</p>
            <p className="text-xs font-semibold text-pink-400">
              Coba ganti kata kunci atau pilih kategori lain meow~
            </p>
          </div>
        ) : (
          sortedDates.map((dateKey) => {
            const items = groups[dateKey];
            const dayExpense = items
              .filter((i) => i.type === 'expense')
              .reduce((s, i) => s + Number(i.amount || 0), 0);

            return (
              <div key={dateKey} className="glass-card rounded-3xl p-4 shadow-soft space-y-2.5">
                <div className="flex items-center justify-between border-b border-pink-100 pb-2 px-1">
                  <span className="font-display text-xs sm:text-sm font-bold text-berry-700">
                    📅 {formatDateReadable(dateKey)}
                  </span>
                  {dayExpense > 0 && (
                    <span className="text-xs font-bold text-pink-500">
                      -{formatRupiah(dayExpense)}
                    </span>
                  )}
                </div>
                {items.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    categories={categories}
                    onClick={onEditTransaction}
                  />
                ))}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

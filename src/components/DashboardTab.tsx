import {
  computeWalletBalances,
  formatMonthLabel,
  formatRupiah,
  getPaletteByIndex,
  normalizePlatform,
  PAYMENT_PLATFORMS,
} from '../lib/constants';
import {
  Category,
  InitialBalances,
  PaymentPlatform,
  RoutineItem,
  SavingEntry,
  SavingGoal,
  Transaction,
} from '../types/finance';
import { ItemAvatar } from './ItemAvatar';
import { TransactionRow } from './TransactionRow';

interface DashboardTabProps {
  selectedMonth: string;
  monthlyBudget: number;
  initialBalances: InitialBalances;
  initialSavingBalance: number;
  hasConfiguredInitialBalances: boolean;
  categories: Category[];
  routineItems: RoutineItem[];
  savingGoals: SavingGoal[];
  savingEntries: SavingEntry[];
  transactions: Transaction[];
  allTransactions: Transaction[];
  onEditBudget: () => void;
  onEditInitialBalances: () => void;
  onSelectCategory: (categoryId: string) => void;
  onSelectPlatform: (platform: PaymentPlatform) => void;
  onGoSavings: () => void;
  onGoCategories: () => void;
  onGoRoutine: () => void;
  onGoAllTransactions: () => void;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
}

export function DashboardTab({
  selectedMonth,
  monthlyBudget,
  initialBalances,
  initialSavingBalance,
  hasConfiguredInitialBalances,
  categories,
  routineItems,
  savingGoals,
  savingEntries,
  transactions,
  allTransactions,
  onEditBudget,
  onEditInitialBalances,
  onSelectCategory,
  onSelectPlatform,
  onGoSavings,
  onGoCategories,
  onGoRoutine,
  onGoAllTransactions,
  onAddTransaction,
  onEditTransaction,
}: DashboardTabProps) {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const pendingRoutineCount = routineItems.filter((item) => {
    const titleLow = item.title.trim().toLowerCase();
    return !expenses.some(
      (tx) =>
        tx.categoryId === item.categoryId &&
        tx.title.trim().toLowerCase() === titleLow,
    );
  }).length;
  const incomes = transactions.filter((t) => t.type === 'income');

  const totalExpense = expenses.reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalIncome = incomes.reduce((s, t) => s + Number(t.amount || 0), 0);
  const remaining = monthlyBudget - totalExpense;
  const rawPercent = monthlyBudget > 0 ? Math.round((totalExpense / monthlyBudget) * 100) : 0;
  const percent = monthlyBudget > 0 ? Math.min(100, rawPercent) : totalExpense > 0 ? 100 : 0;

  let progressBarClass = 'h-full rounded-full bg-gradient-to-r from-white to-berry-500 transition-all duration-500';
  if (monthlyBudget > 0 && totalExpense > monthlyBudget) {
    progressBarClass = 'h-full rounded-full bg-gradient-to-r from-rose-200 to-rose-700 transition-all duration-500';
  } else if (percent >= 80) {
    progressBarClass = 'h-full rounded-full bg-gradient-to-r from-amber-100 to-rose-500 transition-all duration-500';
  }

  let moodEmoji = '😻';
  let moodMessage = 'Purrfect! Kamu hemat banget bulan ini, pertahankan ya!';
  if (expenses.length === 0) {
    moodEmoji = '😺';
    moodMessage = 'Meow! Bulan ini masih bersih nih. Yuk catat belanja pertamamu!';
  } else if (monthlyBudget > 0 && totalExpense > monthlyBudget) {
    moodEmoji = '🙀';
    moodMessage = 'Aduh meow! Pengeluaran sudah melewati limit bulan ini, tahan checkout dulu yuk~';
  } else if (monthlyBudget > 0 && totalExpense / monthlyBudget >= 0.8) {
    moodEmoji = '😿';
    moodMessage = 'Hati-hati ya! Budget tinggal sedikit nih, cek lagi kebutuhan skincare/jajanmu.';
  } else if (monthlyBudget > 0 && totalExpense / monthlyBudget >= 0.5) {
    moodEmoji = '😸';
    moodMessage = 'Bagus! Pengeluaranmu sudah separuh jalan tapi masih aman terkendali!';
  }

  const recentItems = transactions.slice(0, 5);

  return (
    <section className="space-y-5">
      {/* Hero Card with Cat Ears */}
      <div className="relative pt-4">
        <div className="absolute top-0 left-8 w-10 h-6 bg-gradient-to-br from-pink-300 to-pink-400 rounded-t-full -rotate-12 border-2 border-white z-0 flex items-end justify-center overflow-hidden">
          <div className="w-5 h-3 bg-rose-200 rounded-t-full" />
        </div>
        <div className="absolute top-0 right-8 w-10 h-6 bg-gradient-to-bl from-pink-300 to-pink-400 rounded-t-full rotate-12 border-2 border-white z-0 flex items-end justify-center overflow-hidden">
          <div className="w-5 h-3 bg-rose-200 rounded-t-full" />
        </div>

        <div className="relative z-10 rounded-3xl bg-gradient-to-br from-pink-400 via-pink-300 to-rose-300 p-5 sm:p-6 text-white shadow-pastel border-2 border-white overflow-hidden">
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none" aria-hidden="true">
            <svg className="w-36 h-36" viewBox="0 0 100 100" fill="currentColor">
              <ellipse cx="50" cy="64" rx="22" ry="18" />
              <ellipse cx="26" cy="40" rx="9" ry="11" transform="rotate(-20 26 40)" />
              <ellipse cx="42" cy="28" rx="9" ry="12" transform="rotate(-6 42 28)" />
              <ellipse cx="60" cy="28" rx="9" ry="12" transform="rotate(6 60 28)" />
              <ellipse cx="75" cy="41" rx="9" ry="11" transform="rotate(20 75 41)" />
            </svg>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-white/30 backdrop-blur-sm text-xs font-bold tracking-wide">
                  SISA BUDGET BULAN INI
                </span>
                <button
                  type="button"
                  onClick={onEditBudget}
                  className="btn-cute px-2.5 py-0.5 rounded-full bg-white text-pink-600 text-xs font-bold shadow-sm hover:bg-pink-50 flex items-center gap-1"
                >
                  ✏️ Ubah Limit
                </button>
              </div>
              <p className="font-display text-3xl sm:text-4xl font-bold drop-shadow-sm">
                {formatRupiah(remaining)}
              </p>
              <p className="text-xs sm:text-sm font-semibold text-white/95">
                Dari limit bulanan {formatRupiah(monthlyBudget)}
              </p>
            </div>

            <div className="flex items-center gap-3 bg-white/25 backdrop-blur-md rounded-2xl p-3 border border-white/40 max-w-sm">
              <div className="w-12 h-12 rounded-2xl bg-white/90 flex items-center justify-center text-3xl shrink-0 shadow-sm animate-float">
                {moodEmoji}
              </div>
              <p className="text-xs sm:text-sm font-bold leading-snug text-white drop-shadow-sm">
                {moodMessage}
              </p>
            </div>
          </div>

          <div className="mt-5 relative z-10">
            <div className="flex justify-between text-xs font-bold mb-1.5">
              <span>{monthlyBudget > 0 ? `Terpakai ${rawPercent}%` : 'Belum ada limit'}</span>
              <span>Keluar: {formatRupiah(totalExpense)}</span>
            </div>
            <div className="w-full h-4 bg-white/40 rounded-full p-0.5 overflow-hidden shadow-inner">
              <div className={progressBarClass} style={{ width: `${percent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* 3 Mini Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="glass-card rounded-3xl p-4 shadow-soft flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center text-2xl shrink-0">💸</div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-pink-400">Total Pengeluaran</p>
            <p className="font-display text-lg sm:text-xl font-bold text-berry-700 truncate">
              {formatRupiah(totalExpense)}
            </p>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-4 shadow-soft flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-2xl shrink-0">💰</div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-pink-400">Pemasukan Dicatat</p>
            <p className="font-display text-lg sm:text-xl font-bold text-emerald-600 truncate">
              {formatRupiah(totalIncome)}
            </p>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-4 shadow-soft flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-purple-100 flex items-center justify-center text-2xl shrink-0">🛍️</div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-pink-400">Total Catatan</p>
            <p className="font-display text-lg sm:text-xl font-bold text-berry-700 truncate">
              {transactions.length} catatan
            </p>
          </div>
        </div>
      </div>

      {/* Platform / Wallet & Tabungan Breakdown */}
      <div className="space-y-2.5">
        {(() => {
          const walletMap = computeWalletBalances(initialBalances, allTransactions, savingEntries);
          const platformSummaries = PAYMENT_PLATFORMS.map((p) => {
            const w = walletMap[p.id];
            const monthPTxs = transactions.filter((t) => normalizePlatform(t.platform) === p.id);
            const monthIncome = monthPTxs
              .filter((t) => t.type === 'income')
              .reduce((s, t) => s + Number(t.amount || 0), 0);
            const monthExpense = monthPTxs
              .filter((t) => t.type === 'expense')
              .reduce((s, t) => s + Number(t.amount || 0), 0);

            return {
              p,
              startBal: w.startBal,
              currentBalance: w.balance,
              savedOut: w.savedOut,
              savedIn: w.savedIn,
              monthPTxs,
              monthIncome,
              monthExpense,
            };
          });

          const totalWalletBalance = platformSummaries.reduce((s, x) => s + x.currentBalance, 0);
          const totalGoalsSaved = savingGoals.reduce((s, g) => s + Number(g.currentAmount || 0), 0);
          const totalSavingBalance = Math.max(0, Number(initialSavingBalance || 0)) + totalGoalsSaved;
          const totalAssets = totalWalletBalance + totalSavingBalance;

          const monthSavingDeposit = savingEntries
            .filter((e) => e.action === 'deposit' && e.date.slice(0, 7) === selectedMonth)
            .reduce((s, e) => s + Number(e.amount || 0), 0);
          const monthSavingWithdraw = savingEntries
            .filter((e) => e.action === 'withdraw' && e.date.slice(0, 7) === selectedMonth)
            .reduce((s, e) => s + Number(e.amount || 0), 0);

          return (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-berry-700 flex items-center gap-2">
                    <span>👛</span> Dompet & Tabungan
                  </h2>
                  <p className="text-[11px] font-bold text-pink-500">
                    Dompet:{' '}
                    <span className={totalWalletBalance < 0 ? 'text-rose-600' : 'text-berry-700'}>
                      {formatRupiah(totalWalletBalance)}
                    </span>
                    {' • '}Total (+ Tabungan):{' '}
                    <span className="text-pink-600">{formatRupiah(totalAssets)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onEditInitialBalances}
                  className={`btn-cute text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl border shadow-sm flex items-center gap-1.5 ${
                    !hasConfiguredInitialBalances
                      ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white border-pink-400'
                      : 'text-pink-600 bg-white border-pink-200 hover:bg-pink-50'
                  }`}
                >
                  <span>✏️</span>
                  <span>{hasConfiguredInitialBalances ? 'Ubah Saldo Awal' : 'Atur Saldo Awal'}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {platformSummaries.map(({ p, startBal, currentBalance, savedOut, savedIn, monthPTxs, monthIncome, monthExpense }) => {
                  const netSavedMove = savedOut - savedIn;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectPlatform(p.id)}
                      className="btn-cute text-left glass-card rounded-3xl p-3.5 sm:p-4 shadow-soft hover:shadow-pastel border-2 space-y-2 min-w-0 flex flex-col justify-between"
                      style={{ borderColor: p.border }}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 border"
                            style={{ background: p.bg, borderColor: p.border }}
                          >
                            {p.emoji}
                          </span>
                          <span className="font-display font-bold text-xs sm:text-sm text-berry-700 truncate">
                            {p.label}
                          </span>
                        </div>
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 hidden sm:inline"
                          style={{ background: p.bg, color: p.text }}
                        >
                          {monthPTxs.length}x
                        </span>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-pink-400 uppercase tracking-wide">
                          Saldo Sekarang
                        </p>
                        <p
                          className="font-display text-base sm:text-lg font-bold truncate"
                          style={{ color: currentBalance < 0 ? '#e11d48' : p.text }}
                        >
                          {formatRupiah(currentBalance)}
                        </p>
                        <p className="text-[10px] font-semibold text-pink-400 truncate">
                          Awal: {formatRupiah(startBal)}
                          {netSavedMove !== 0
                            ? ` • Tabung ${netSavedMove > 0 ? '-' : '+'}${formatRupiah(Math.abs(netSavedMove))}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-bold pt-1 border-t border-pink-100">
                        <span className="text-emerald-600 truncate">+{formatRupiah(monthIncome)}</span>
                        <span className="text-rose-500 truncate">-{formatRupiah(monthExpense)}</span>
                      </div>
                    </button>
                  );
                })}

                {/* Connected Tabungan Card */}
                <button
                  type="button"
                  onClick={onGoSavings}
                  className="btn-cute text-left glass-card rounded-3xl p-3.5 sm:p-4 shadow-soft hover:shadow-pastel border-2 border-pink-300 bg-gradient-to-br from-pink-50/80 to-white space-y-2 min-w-0 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 border border-pink-200 bg-pink-100">
                        🫙
                      </span>
                      <span className="font-display font-bold text-xs sm:text-sm text-berry-700 truncate">
                        Tabungan
                      </span>
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 bg-pink-100 text-pink-700 hidden sm:inline">
                      {savingGoals.length} celengan
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-pink-400 uppercase tracking-wide">
                      Total Tersimpan
                    </p>
                    <p className="font-display text-base sm:text-lg font-bold truncate text-pink-600">
                      {formatRupiah(totalSavingBalance)}
                    </p>
                    <p className="text-[10px] font-semibold text-pink-400 truncate">
                      Awal: {formatRupiah(initialSavingBalance)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-bold pt-1 border-t border-pink-100">
                    <span className="text-emerald-600 truncate">+{formatRupiah(monthSavingDeposit)}</span>
                    <span className="text-amber-600 truncate">−{formatRupiah(monthSavingWithdraw)}</span>
                  </div>
                </button>
              </div>
            </>
          );
        })()}
      </div>

      {/* Routine Re-purchase Quick Shortcut */}
      <button
        type="button"
        onClick={onGoRoutine}
        className="btn-cute w-full text-left glass-card rounded-3xl p-4 shadow-soft hover:shadow-pastel border-2 border-pink-200 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-pink-100 to-rose-100 flex items-center justify-center text-2xl shrink-0">
            🔁
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm sm:text-base text-berry-700 truncate">
              Keperluan Rutin ({formatMonthLabel(selectedMonth)})
            </p>
            <p className="text-xs font-semibold text-pink-500 truncate">
              {routineItems.length === 0
                ? 'Simpan daftar skincare & belanja rutin biar gampang re-purchase'
                : pendingRoutineCount > 0
                  ? `${pendingRoutineCount} dari ${routineItems.length} item belum dibeli bulan ini`
                  : `Semua ${routineItems.length} barang rutin sudah tercatat bulan ini ✨`}
            </p>
          </div>
        </div>
        <span className="shrink-0 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold shadow-sm">
          Re-purchase →
        </span>
      </button>

      {/* Category Summary Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-berry-700 flex items-center gap-2">
            <span>🎀</span> Ringkasan per Kategori
          </h2>
          <button
            type="button"
            onClick={onGoCategories}
            className="btn-cute text-xs sm:text-sm font-bold text-pink-600 bg-white px-3 py-1.5 rounded-xl border border-pink-200 hover:bg-pink-50 shadow-sm"
          >
            + Kelola / Tambah
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {categories.map((cat) => {
            const catExpenses = expenses.filter((t) => t.categoryId === cat.id);
            const catTotal = catExpenses.reduce((s, t) => s + Number(t.amount || 0), 0);
            const pal = getPaletteByIndex(cat.paletteIndex);
            const hasLimit = Number(cat.limit) > 0;
            const catPercent = hasLimit ? Math.min(100, Math.round((catTotal / Number(cat.limit)) * 100)) : 0;
            const isOver = hasLimit && catTotal > Number(cat.limit);

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="btn-cute text-left glass-card rounded-3xl p-3.5 sm:p-4 shadow-soft hover:shadow-pastel border-2 flex flex-col gap-2 min-w-0"
                style={{ borderColor: pal.border }}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <ItemAvatar
                    imageUrl={cat.imageUrl}
                    emoji={cat.emoji}
                    alt={cat.name}
                    className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden border"
                    emojiClassName="text-xl"
                    style={{ background: pal.bg, borderColor: pal.border }}
                  />
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded-full truncate"
                    style={{ background: pal.bg, color: pal.text }}
                  >
                    {catExpenses.length} item
                  </span>
                </div>
                <div className="min-w-0 w-full">
                  <p className="font-display font-bold text-sm text-berry-700 truncate">{cat.name}</p>
                  <p
                    className="font-display font-bold text-base sm:text-lg truncate"
                    style={{ color: isOver ? '#e11d48' : pal.text }}
                  >
                    {formatRupiah(catTotal)}
                  </p>
                </div>
                {hasLimit ? (
                  <div className="w-full space-y-1">
                    <div className="w-full h-2 rounded-full bg-pink-50 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${catPercent}%`,
                          background: isOver ? '#f43f5e' : pal.color,
                        }}
                      />
                    </div>
                    <p
                      className={`text-[10px] font-bold truncate ${
                        isOver ? 'text-rose-500' : 'text-pink-400'
                      }`}
                    >
                      {isOver ? 'Lewat limit!' : `${catPercent}% dari ${formatRupiah(cat.limit)}`}
                    </p>
                  </div>
                ) : (
                  <p className="text-[10px] font-bold text-pink-300 truncate">
                    {cat.desc || 'Tanpa limit khusus'}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 shadow-soft space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-berry-700 flex items-center gap-2">
            <span>🐾</span> Transaksi Terbaru
          </h2>
          <button
            type="button"
            onClick={onGoAllTransactions}
            className="text-xs sm:text-sm font-bold text-pink-500 hover:text-berry-600 transition"
          >
            Lihat Semua →
          </button>
        </div>

        <div className="space-y-2.5">
          {recentItems.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <div className="text-4xl">😴</div>
              <p className="text-sm font-bold text-pink-400">
                Belum ada catatan di bulan {formatMonthLabel(selectedMonth)}
              </p>
              <button
                type="button"
                onClick={onAddTransaction}
                className="btn-cute mt-2 px-4 py-2 rounded-2xl bg-pink-100 text-berry-700 text-xs font-bold hover:bg-pink-200"
              >
                + Catat Pengeluaran Pertama
              </button>
            </div>
          ) : (
            recentItems.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                categories={categories}
                onClick={onEditTransaction}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}

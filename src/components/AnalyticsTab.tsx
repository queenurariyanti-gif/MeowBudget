import { useState } from 'react';
import {
  formatMonthLabel,
  formatRupiah,
  getPaletteByIndex,
  shiftMonth,
} from '../lib/constants';
import { Category, Transaction } from '../types/finance';

interface AnalyticsTabProps {
  selectedMonth: string;
  monthlyBudget: number;
  categories: Category[];
  monthTransactions: Transaction[];
  allTransactions: Transaction[];
  onSelectMonth: (monthKey: string) => void;
  onAskAi: (prompt: string) => void;
  onDownloadCsv: () => void;
  onCopySummary: () => void;
  onClearAllTransactions: () => void;
  onResetDemo: () => void;
}

export function AnalyticsTab({
  selectedMonth,
  monthlyBudget,
  categories,
  monthTransactions,
  allTransactions,
  onSelectMonth,
  onAskAi,
  onDownloadCsv,
  onCopySummary,
  onClearAllTransactions,
  onResetDemo,
}: AnalyticsTabProps) {
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);
  const [rangeMonths, setRangeMonths] = useState<3 | 6>(6);

  const expenses = monthTransactions.filter((t) => t.type === 'expense');
  const incomes = monthTransactions.filter((t) => t.type === 'income');
  const totalExpense = expenses.reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalIncome = incomes.reduce((s, t) => s + Number(t.amount || 0), 0);
  const netBalance = totalIncome - totalExpense;

  const breakdown = categories
    .map((cat) => {
      const amount = expenses
        .filter((t) => t.categoryId === cat.id)
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const count = expenses.filter((t) => t.categoryId === cat.id).length;
      const percent = totalExpense > 0 ? (amount / totalExpense) * 100 : 0;
      return { cat, amount, count, percent };
    })
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  // Multi-month comparison series
  const comparisonSeries = Array.from({ length: rangeMonths }, (_, idx) => {
    const offset = idx - (rangeMonths - 1);
    const monthKey = shiftMonth(selectedMonth, offset);
    const mTxs = allTransactions.filter((t) => t.monthKey === monthKey);
    const exp = mTxs
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const inc = mTxs
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const shortLabel = formatMonthLabel(monthKey).split(' ')[0].slice(0, 3);
    return { monthKey, shortLabel, exp, inc };
  });

  const maxBarValue = Math.max(
    1,
    monthlyBudget,
    ...comparisonSeries.flatMap((m) => [m.exp, m.inc]),
  );

  // Previous month comparison for feedback
  const prevMonthKey = shiftMonth(selectedMonth, -1);
  const prevMonthExpense = allTransactions
    .filter((t) => t.monthKey === prevMonthKey && t.type === 'expense')
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const expDiff = totalExpense - prevMonthExpense;
  const expDiffPct = prevMonthExpense > 0 ? Math.round((expDiff / prevMonthExpense) * 100) : null;
  const budgetPct = monthlyBudget > 0 ? Math.round((totalExpense / monthlyBudget) * 100) : 0;
  const savingRate = totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : null;

  const topCat = breakdown[0] || null;
  const feedbackTips: string[] = [];
  if (expenses.length === 0 && incomes.length === 0) {
    feedbackTips.push(
      `Belum ada transaksi di ${formatMonthLabel(selectedMonth)}. Yuk mulai catat agar analisis bulanan makin akurat!`,
    );
  } else {
    if (monthlyBudget > 0 && totalExpense > monthlyBudget) {
      feedbackTips.push(
        `Pengeluaran melewati limit bulanan sebesar ${formatRupiah(totalExpense - monthlyBudget)} (${budgetPct}%). Coba rem belanja non-primer sampai akhir bulan ya.`,
      );
    } else if (monthlyBudget > 0 && budgetPct >= 80) {
      feedbackTips.push(
        `Budget sudah terpakai ${budgetPct}%. Sisihkan untuk kebutuhan wajib dulu dan tunda wishlist sementara.`,
      );
    } else if (monthlyBudget > 0 && totalExpense > 0) {
      feedbackTips.push(
        `Keren! Pengeluaran masih ${budgetPct}% dari limit bulanan (${formatRupiah(monthlyBudget - totalExpense)} tersisa).`,
      );
    }

    if (expDiffPct !== null && totalExpense > 0) {
      if (expDiffPct > 15) {
        feedbackTips.push(
          `Pengeluaran naik ${expDiffPct}% dibanding ${formatMonthLabel(prevMonthKey)} (+${formatRupiah(expDiff)}). Cek transaksi terbesar bulan ini supaya tidak kebobolan lagi.`,
        );
      } else if (expDiffPct < -5) {
        feedbackTips.push(
          `Mantap! Pengeluaran turun ${Math.abs(expDiffPct)}% dibanding ${formatMonthLabel(prevMonthKey)}. Selisihnya cocok banget buat masuk ke celengan Tabungan!`,
        );
      }
    }

    if (topCat && topCat.percent >= 40) {
      feedbackTips.push(
        `Porsi terbesar ada di kategori ${topCat.cat.emoji} ${topCat.cat.name} (${topCat.percent.toFixed(0)}%). Pertimbangkan pasang limit khusus di kategori ini.`,
      );
    }

    if (savingRate !== null) {
      if (savingRate >= 20) {
        feedbackTips.push(
          `Rasio tabungan/sisa bulan ini bagus banget (${savingRate}% dari pemasukan). Yuk pindahkan ke target Tabungan!`,
        );
      } else if (savingRate < 0) {
        feedbackTips.push(
          `Pengeluaran lebih besar dari pemasukan bulan ini (${formatRupiah(Math.abs(netBalance))}). Evaluasi langganan atau jajan rutin bulan depan.`,
        );
      }
    }
  }

  let moodEmoji = '😸';
  let moodTitle = `Kondisi ${formatMonthLabel(selectedMonth)} Stabil`;
  if (monthlyBudget > 0 && totalExpense > monthlyBudget) {
    moodEmoji = '🙀';
    moodTitle = `Waspada! ${formatMonthLabel(selectedMonth)} Over Budget`;
  } else if (savingRate !== null && savingRate < 0) {
    moodEmoji = '😿';
    moodTitle = `Perlu Rem Pengeluaran di ${formatMonthLabel(selectedMonth)}`;
  } else if (monthlyBudget > 0 && budgetPct <= 70 && totalExpense > 0) {
    moodEmoji = '😻';
    moodTitle = `Keuangan ${formatMonthLabel(selectedMonth)} Sehat Banget!`;
  }

  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const activeItem = breakdown.find((b) => b.cat.id === hoveredCatId) || null;
  let offsetAccum = 0;

  return (
    <section className="space-y-4">
      {/* Multi-Month Comparison Chart */}
      <div className="glass-card rounded-3xl p-5 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-berry-700 flex items-center gap-2">
              <span>📈</span> Perbandingan Antar Bulan
            </h2>
            <p className="text-xs font-semibold text-pink-400">
              Bandingkan pemasukan & pengeluaran beberapa bulan. Ketuk batang bulan untuk membuka detailnya.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-pink-50 p-1 rounded-2xl">
            {([3, 6] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRangeMonths(n)}
                className={`btn-cute px-3 py-1 rounded-xl text-xs font-bold ${
                  rangeMonths === n
                    ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-sm'
                    : 'text-pink-500 hover:bg-pink-100'
                }`}
              >
                {n} Bulan
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-bold">
          <span className="flex items-center gap-1.5 text-emerald-600">
            <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" />
            Pemasukan
          </span>
          <span className="flex items-center gap-1.5 text-pink-600">
            <span className="w-3 h-3 rounded-full bg-pink-400 inline-block" />
            Pengeluaran
          </span>
        </div>

        {/* Interactive Bar Chart */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-3 pt-2" style={{ gridTemplateColumns: `repeat(${rangeMonths}, minmax(0, 1fr))` }}>
          {comparisonSeries.map((m) => {
            const isSelected = m.monthKey === selectedMonth;
            const incHeight = m.inc > 0 ? Math.max(6, Math.round((m.inc / maxBarValue) * 100)) : 0;
            const expHeight = m.exp > 0 ? Math.max(6, Math.round((m.exp / maxBarValue) * 100)) : 0;

            return (
              <button
                key={m.monthKey}
                type="button"
                onClick={() => onSelectMonth(m.monthKey)}
                title={`${formatMonthLabel(m.monthKey)}\nMasuk: ${formatRupiah(m.inc)}\nKeluar: ${formatRupiah(m.exp)}`}
                className={`btn-cute flex flex-col items-center gap-1.5 p-2 rounded-2xl border-2 transition ${
                  isSelected
                    ? 'bg-pink-50/90 border-pink-400 shadow-sm'
                    : 'bg-berry-50/40 border-transparent hover:border-pink-200'
                }`}
              >
                <div className="h-32 w-full flex items-end justify-center gap-1.5 px-1">
                  <div className="w-3 sm:w-4 h-full flex items-end">
                    <div
                      className="w-full rounded-t-lg bg-emerald-400 transition-all duration-500"
                      style={{ height: `${incHeight}%` }}
                    />
                  </div>
                  <div className="w-3 sm:w-4 h-full flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-500 ${
                        monthlyBudget > 0 && m.exp > monthlyBudget ? 'bg-rose-500' : 'bg-pink-400'
                      }`}
                      style={{ height: `${expHeight}%` }}
                    />
                  </div>
                </div>
                <span
                  className={`font-display text-xs font-bold ${
                    isSelected ? 'text-berry-700' : 'text-pink-400'
                  }`}
                >
                  {m.shortLabel}
                </span>
                <span className="text-[10px] font-bold text-pink-500 truncate max-w-full">
                  {m.exp >= 1_000_000
                    ? `${(m.exp / 1_000_000).toFixed(1)}jt`
                    : m.exp >= 1_000
                      ? `${Math.round(m.exp / 1_000)}rb`
                      : '0'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback & Evaluation Card */}
      <div className="glass-card rounded-3xl p-5 shadow-soft border-2 border-pink-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-pink-100 flex items-center justify-center text-3xl shrink-0">
              {moodEmoji}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-berry-700 leading-snug">
                {moodTitle}
              </h2>
              <p className="text-xs font-bold text-pink-500">
                Masuk {formatRupiah(totalIncome)} • Keluar {formatRupiah(totalExpense)} • Selisih{' '}
                <span className={netBalance < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                  {netBalance >= 0 ? '+' : ''}
                  {formatRupiah(netBalance)}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Tolong evaluasi keuanganku di bulan ${formatMonthLabel(selectedMonth)} dan bandingkan dengan bulan sebelumnya. Kasih saran praktis buat kelola uang dan nabung lebih baik!`,
              )
            }
            className="btn-cute px-4 py-2 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs sm:text-sm font-bold shadow-sm flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>💬</span> Diskusi Bareng MeowBot
          </button>
        </div>

        <ul className="space-y-2 pt-1">
          {feedbackTips.map((tip) => (
            <li
              key={tip}
              className="flex items-start gap-2 text-xs sm:text-sm font-semibold text-berry-800 bg-berry-50/80 border border-pink-100 rounded-2xl px-3.5 py-2.5"
            >
              <span className="shrink-0">💡</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Donut Chart Card */}
        <div className="glass-card rounded-3xl p-5 shadow-soft flex flex-col items-center">
          <h2 className="font-display text-lg font-bold text-berry-700 self-start flex items-center gap-2 mb-3">
            <span>🍩</span> Proporsi Pengeluaran
          </h2>
          <div className="relative w-56 h-56 flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#ffe4ee"
                strokeWidth="28"
              />
              {totalExpense > 0 &&
                breakdown.map((item) => {
                  const segmentLength = (item.amount / totalExpense) * circumference;
                  const pal = getPaletteByIndex(item.cat.paletteIndex);
                  const currentOffset = -offsetAccum;
                  offsetAccum += segmentLength;
                  const isActive = hoveredCatId === item.cat.id;

                  return (
                    <circle
                      key={item.cat.id}
                      cx="100"
                      cy="100"
                      r={radius}
                      fill="none"
                      stroke={pal.color}
                      strokeWidth={isActive ? 34 : 28}
                      strokeDasharray={`${segmentLength} ${circumference}`}
                      strokeDashoffset={currentOffset}
                      className="donut-segment"
                      onMouseEnter={() => setHoveredCatId(item.cat.id)}
                      onMouseLeave={() => setHoveredCatId(null)}
                      onClick={() =>
                        setHoveredCatId((prev) => (prev === item.cat.id ? null : item.cat.id))
                      }
                    />
                  );
                })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-2xl mb-0.5">
                {activeItem ? activeItem.cat.emoji : totalExpense > 0 ? '🐱' : '😴'}
              </span>
              <span className="text-[11px] font-bold text-pink-400 uppercase tracking-wide">
                {activeItem
                  ? `${activeItem.cat.name} (${activeItem.percent.toFixed(0)}%)`
                  : 'Total Keluar'}
              </span>
              <span className="font-display text-base font-bold text-berry-700 leading-tight">
                {formatRupiah(activeItem ? activeItem.amount : totalExpense)}
              </span>
            </div>
          </div>
          <p className="text-[11px] font-semibold text-pink-400 mt-2 text-center">
            Sentuh atau arahkan kursor ke bagian warna untuk melihat detail
          </p>
        </div>

        {/* Ranking Breakdown Card */}
        <div className="glass-card rounded-3xl p-5 shadow-soft flex flex-col">
          <h2 className="font-display text-lg font-bold text-berry-700 flex items-center gap-2 mb-3">
            <span>🏆</span> Rincian Terbesar Bulan Ini
          </h2>
          <div className="space-y-3 flex-1">
            {breakdown.length === 0 ? (
              <div className="text-center py-8 text-pink-400 text-sm font-bold">
                Belum ada data pengeluaran untuk dianalisis di bulan ini 🐾
              </div>
            ) : (
              breakdown.map((item, idx) => {
                const pal = getPaletteByIndex(item.cat.paletteIndex);
                return (
                  <div key={item.cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 text-center text-pink-400">#{idx + 1}</span>
                        <span>{item.cat.emoji}</span>
                        <span className="text-berry-700 truncate">{item.cat.name}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span style={{ color: pal.text }}>{formatRupiah(item.amount)}</span>
                        <span className="text-[11px] text-pink-400 ml-1">
                          ({item.percent.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-pink-50 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${item.percent}%`, background: pal.color }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Data Backup & Reset */}
      <div className="glass-card rounded-3xl p-5 shadow-soft space-y-3">
        <h2 className="font-display text-lg font-bold text-berry-700 flex items-center gap-2">
          <span>⚙️</span> Cadangkan & Atur Data
        </h2>
        <p className="text-xs sm:text-sm font-semibold text-pink-500">
          Semua catatan tersimpan otomatis di database cloud yang terhubung dengan akun emailmu. Kamu juga bisa mengunduh CSV atau mulai dari awal kapan saja.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={onDownloadCsv}
            className="btn-cute px-4 py-2.5 rounded-2xl bg-pink-100 hover:bg-pink-200 text-berry-700 text-sm font-bold flex items-center gap-2"
          >
            📥 Unduh File CSV
          </button>
          <button
            type="button"
            onClick={onCopySummary}
            className="btn-cute px-4 py-2.5 rounded-2xl bg-purple-100 hover:bg-purple-200 text-purple-800 text-sm font-bold flex items-center gap-2"
          >
            📋 Salin Teks Rekap
          </button>
          <button
            type="button"
            onClick={onClearAllTransactions}
            className="btn-cute px-4 py-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-sm font-bold flex items-center gap-2"
          >
            🗑️ Kosongkan Transaksi
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="btn-cute px-4 py-2.5 rounded-2xl bg-white hover:bg-pink-50 text-pink-600 border border-pink-200 text-sm font-bold flex items-center gap-2"
          >
            🔄 Muat Ulang Data Contoh
          </button>
        </div>
      </div>
    </section>
  );
}

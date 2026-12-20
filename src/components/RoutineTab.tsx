import { useState } from 'react';
import {
  formatMonthLabel,
  formatRupiah,
  formatShortDate,
  getPaletteByIndex,
  getPlatformMeta,
} from '../lib/constants';
import { Category, RoutineItem, Transaction } from '../types/finance';
import { ItemAvatar } from './ItemAvatar';

interface RoutineTabProps {
  selectedMonth: string;
  categories: Category[];
  routineItems: RoutineItem[];
  monthTransactions: Transaction[];
  busy: boolean;
  onAddRoutine: () => void;
  onEditRoutine: (item: RoutineItem) => void;
  onDeleteRoutine: (item: RoutineItem) => void;
  onRepurchase: (item: RoutineItem) => void;
  onSeedSampleRoutines: () => void;
}

export function RoutineTab({
  selectedMonth,
  categories,
  routineItems,
  monthTransactions,
  busy,
  onAddRoutine,
  onEditRoutine,
  onDeleteRoutine,
  onRepurchase,
  onSeedSampleRoutines,
}: RoutineTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const monthExpenses = monthTransactions.filter((t) => t.type === 'expense');

  const isPurchasedInMonth = (item: RoutineItem): Transaction | undefined => {
    const titleLow = item.title.trim().toLowerCase();
    return monthExpenses.find(
      (tx) =>
        tx.categoryId === item.categoryId &&
        tx.title.trim().toLowerCase() === titleLow,
    );
  };

  const enriched = routineItems.map((item) => {
    const matchedTx = isPurchasedInMonth(item);
    return { item, matchedTx, boughtThisMonth: Boolean(matchedTx) };
  });

  const boughtCount = enriched.filter((e) => e.boughtThisMonth).length;
  const totalEstimated = enriched.reduce((sum, e) => sum + Number(e.item.defaultAmount || 0), 0);
  const pendingEstimated = enriched
    .filter((e) => !e.boughtThisMonth)
    .reduce((sum, e) => sum + Number(e.item.defaultAmount || 0), 0);

  const categoryEstimates = categories
    .map((cat) => {
      const catEntries = enriched.filter((e) => e.item.categoryId === cat.id);
      if (catEntries.length === 0) return null;
      const total = catEntries.reduce((sum, e) => sum + Number(e.item.defaultAmount || 0), 0);
      const bought = catEntries.filter((e) => e.boughtThisMonth).length;
      return { cat, count: catEntries.length, bought, total };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const filtered = enriched.filter(({ item, boughtThisMonth }) => {
    if (statusFilter === 'pending' && boughtThisMonth) return false;
    if (statusFilter === 'done' && !boughtThisMonth) return false;
    if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) return false;
    return true;
  });

  return (
    <section className="space-y-4">
      {/* Header Card */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
              <span>🔁</span> Daftar Keperluan Rutin
            </h2>
            <p className="text-xs sm:text-sm text-pink-500 font-semibold">
              Tinggal pencet <strong>Re-purchase</strong> untuk mencatat ulang di bulan{' '}
              <span className="text-berry-700 font-bold">{formatMonthLabel(selectedMonth)}</span>{' '}
              lalu ubah harga &amp; rinciannya
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onAddRoutine}
            className="btn-cute px-4 py-2.5 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-semibold shadow-pastel flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
          >
            <span className="text-lg leading-none">+</span> Tambah Rutin
          </button>
        </div>

        {routineItems.length > 0 && (
          <>
            {/* Mini Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-pink-50/90 border border-pink-100 p-3">
                <p className="text-[11px] font-bold text-pink-400">Progress {formatMonthLabel(selectedMonth)}</p>
                <p className="font-display text-lg font-bold text-berry-700">
                  {boughtCount}/{routineItems.length} dibeli
                </p>
              </div>
              <div className="rounded-2xl bg-rose-50/80 border border-rose-100 p-3">
                <p className="text-[11px] font-bold text-rose-400">Estimasi Sisa Rutin</p>
                <p className="font-display text-lg font-bold text-rose-600 truncate">
                  {formatRupiah(pendingEstimated)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-2xl bg-purple-50/80 border border-purple-100 p-3">
                <p className="text-[11px] font-bold text-purple-400">Total Daftar Rutin</p>
                <p className="font-display text-lg font-bold text-purple-700 truncate">
                  {formatRupiah(totalEstimated)}
                </p>
              </div>
            </div>

            {/* Estimated Total per Category */}
            {categoryEstimates.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-berry-700 flex items-center gap-1.5">
                    <span>🧮</span> Estimasi Total Rutin per Kategori
                  </h3>
                  {categoryFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className="text-[11px] font-bold text-pink-500 hover:underline"
                    >
                      Reset filter
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {categoryEstimates.map(({ cat, count, bought, total }) => {
                    const pal = getPaletteByIndex(cat.paletteIndex);
                    const isSelected = categoryFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryFilter(isSelected ? 'all' : cat.id)}
                        className={`btn-cute text-left rounded-2xl p-3 border-2 transition space-y-1.5 min-w-0 ${
                          isSelected ? 'ring-2 ring-offset-1 ring-pink-400 shadow-sm' : 'bg-white/90 hover:bg-pink-50/60'
                        }`}
                        style={{
                          borderColor: isSelected ? pal.color : pal.border,
                          background: isSelected ? pal.bg : undefined,
                        }}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <ItemAvatar
                            imageUrl={cat.imageUrl}
                            emoji={cat.emoji}
                            alt={cat.name}
                            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border"
                            emojiClassName="text-base"
                            style={{ background: pal.bg, borderColor: pal.border }}
                          />
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                            style={{ background: pal.bg, color: pal.text }}
                          >
                            {bought}/{count} dibeli
                          </span>
                        </div>
                        <p className="font-display font-bold text-xs text-berry-700 truncate">
                          {cat.name}
                        </p>
                        <p
                          className="font-display font-bold text-sm truncate"
                          style={{ color: pal.text }}
                        >
                          {formatRupiah(total)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Status Filter Chips */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `✨ Semua (${routineItems.length})` },
                  { id: 'pending', label: `🛍️ Belum Dibeli (${routineItems.length - boughtCount})` },
                  { id: 'done', label: `✅ Sudah Dibeli (${boughtCount})` },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`btn-cute px-3.5 py-1.5 rounded-full text-xs font-bold border-2 transition ${
                      active
                        ? 'bg-pink-400 text-white border-pink-400 shadow-sm'
                        : 'bg-white text-pink-500 border-pink-100 hover:bg-pink-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Category Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`btn-cute shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                  categoryFilter === 'all'
                    ? 'bg-berry-700 text-white border-berry-700'
                    : 'bg-white text-pink-500 border-pink-100 hover:bg-pink-50'
                }`}
              >
                Semua Kategori
              </button>
              {categories.map((cat) => {
                const active = categoryFilter === cat.id;
                const pal = getPaletteByIndex(cat.paletteIndex);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className="btn-cute shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border transition"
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
          </>
        )}
      </div>

      {/* Routine List or Empty State */}
      {routineItems.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 sm:p-10 text-center space-y-3 shadow-soft">
          <div className="text-5xl animate-float">🛍️</div>
          <h3 className="font-display text-lg font-bold text-berry-700">
            Belum ada keperluan rutin yang disimpan
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-pink-400 max-w-md mx-auto">
            Simpan skincare, bodycare, shampoo, kuota internet, atau kebutuhan bulanan lainnya di sini. Nanti tiap bulan tinggal pencet <strong>Re-purchase</strong> dan sesuaikan harganya!
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={onAddRoutine}
              className="btn-cute px-5 py-2.5 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold shadow-pastel disabled:opacity-60"
            >
              + Tambah Barang Rutin
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onSeedSampleRoutines}
              className="btn-cute px-4 py-2.5 rounded-2xl bg-pink-50 hover:bg-pink-100 text-berry-700 border border-pink-200 text-sm font-bold disabled:opacity-60"
            >
              ✨ Muat Contoh Rutin
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 text-center space-y-2 shadow-soft">
          <div className="text-4xl">😻</div>
          <p className="font-display font-bold text-berry-700">Tidak ada barang rutin di filter ini</p>
          <p className="text-xs font-semibold text-pink-400">
            {statusFilter === 'pending'
              ? `Semua keperluan rutin sudah kamu beli di bulan ${formatMonthLabel(selectedMonth)}!`
              : 'Coba pilih filter atau kategori lain meow~'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map(({ item, matchedTx, boughtThisMonth }) => {
            const cat = categories.find((c) => c.id === item.categoryId);
            const pal = getPaletteByIndex(cat?.paletteIndex ?? 0);
            const platform = getPlatformMeta(item.platform);
            const intervalLabel =
              item.intervalMonths === 12
                ? 'Tiap 1 thn'
                : `Tiap ${item.intervalMonths} bln`;

            return (
              <div
                key={item.id}
                className="glass-card rounded-3xl p-4 shadow-soft flex flex-col justify-between gap-3 border-2 transition"
                style={{
                  borderColor: boughtThisMonth ? '#a7f3d0' : pal.border,
                }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <ItemAvatar
                        imageUrl={item.imageUrl || cat?.imageUrl}
                        emoji={cat?.emoji || '🔁'}
                        alt={item.title}
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border overflow-hidden"
                        emojiClassName="text-2xl"
                        style={{ background: pal.bg, borderColor: pal.border }}
                      />
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-base text-berry-700 leading-snug line-clamp-1">
                          {item.title}
                        </h3>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                            style={{ background: pal.bg, color: pal.text }}
                          >
                            {cat?.name || 'Lainnya'}
                          </span>
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                            style={{
                              background: platform.bg,
                              color: platform.text,
                              borderColor: platform.border,
                            }}
                          >
                            {platform.emoji} {platform.label}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-berry-50 text-pink-500 border border-pink-100">
                            {intervalLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                        boughtThisMonth
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-pink-50 text-pink-600 border-pink-200'
                      }`}
                    >
                      {boughtThisMonth ? '✅ Sudah' : '⏳ Belum'}
                    </span>
                  </div>

                  {/* Price & Last Purchased Info */}
                  <div className="bg-berry-50/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold">
                    <div className="min-w-0">
                      <p className="text-[10px] text-pink-400 uppercase tracking-wide">
                        Harga Terakhir / Patokan
                      </p>
                      <p className="font-display text-base font-bold text-berry-700 truncate">
                        {formatRupiah(item.defaultAmount)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] text-pink-400 uppercase tracking-wide">
                        Terakhir Beli
                      </p>
                      <p className="text-berry-700">
                        {matchedTx
                          ? formatShortDate(matchedTx.date)
                          : formatShortDate(item.lastPurchasedDate)}
                      </p>
                    </div>
                  </div>

                  {(item.store || item.note) && (
                    <p className="text-xs font-semibold text-pink-500 line-clamp-2 px-0.5">
                      {item.store ? `🏪 ${item.store}` : ''}
                      {item.store && item.note ? ' • ' : ''}
                      {item.note}
                    </p>
                  )}
                </div>

                {/* Action Row */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRepurchase(item)}
                    className={`btn-cute flex-1 py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-60 ${
                      boughtThisMonth
                        ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : 'bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white shadow-pastel hover:brightness-105'
                    }`}
                  >
                    <span>🛍️</span>
                    <span>
                      {boughtThisMonth
                        ? `Beli Lagi (${formatMonthLabel(selectedMonth).split(' ')[0]})`
                        : `Re-purchase ${formatMonthLabel(selectedMonth).split(' ')[0]}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    title="Edit template rutin"
                    onClick={() => onEditRoutine(item)}
                    className="btn-cute w-10 h-10 rounded-2xl bg-pink-50 hover:bg-pink-100 text-berry-700 text-sm font-bold flex items-center justify-center shrink-0"
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    title="Hapus dari daftar rutin"
                    onClick={() => onDeleteRoutine(item)}
                    className="btn-cute w-10 h-10 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-sm font-bold flex items-center justify-center shrink-0"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

import { useState } from 'react';
import {
  computeSavingProgress,
  formatRupiah,
  formatShortDate,
  getCatGrowthStage,
  getPaletteByIndex,
  getPlatformMeta,
} from '../lib/constants';
import { SavingEntry, SavingGoal } from '../types/finance';
import { GlassJarVisual, GrowingCatVisual } from './SavingVisuals';

interface SavingTabProps {
  initialSavingBalance: number;
  savingGoals: SavingGoal[];
  savingEntries: SavingEntry[];
  busy: boolean;
  onEditInitialSavingBalance: () => void;
  onAddGoal: () => void;
  onEditGoal: (goal: SavingGoal) => void;
  onDeleteGoal: (goal: SavingGoal) => void;
  onOpenEntry: (goal: SavingGoal, action: 'deposit' | 'withdraw') => void;
}

export function SavingTab({
  initialSavingBalance,
  savingGoals,
  savingEntries,
  busy,
  onEditInitialSavingBalance,
  onAddGoal,
  onEditGoal,
  onDeleteGoal,
  onOpenEntry,
}: SavingTabProps) {
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);

  const totalGoalsSaved = savingGoals.reduce((s, g) => s + Number(g.currentAmount || 0), 0);
  const totalSaved = Math.max(0, Number(initialSavingBalance || 0)) + totalGoalsSaved;
  const heroProgress = computeSavingProgress(totalSaved, 0);
  const masterCatStage = getCatGrowthStage(heroProgress.percent);

  return (
    <section className="space-y-4">
      {/* Master Cat Mascot & Overall Saving Hero */}
      <div className="glass-card rounded-3xl p-5 shadow-pastel border-2 border-pink-200 flex flex-col sm:flex-row items-center gap-4">
        <GrowingCatVisual
          percent={heroProgress.percent}
          accentColor="#ec4899"
          size="lg"
          badgeLabel={`LV.${masterCatStage.level}`}
        />
        <div className="flex-1 text-center sm:text-left space-y-2 min-w-0 w-full">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-pink-100 text-berry-700 text-[11px] font-bold">
              {masterCatStage.badgeEmoji} LV.{masterCatStage.level} • {masterCatStage.name}
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-berry-700 truncate">
            {formatRupiah(totalSaved)}
          </h2>
          <p className="text-xs font-bold text-pink-500">
            Saldo Awal: {formatRupiah(initialSavingBalance)} • Total Celengan: {formatRupiah(totalGoalsSaved)}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-pink-400">
            {heroProgress.nextMilestone
              ? `Nabung bebas sebanyak yang kamu bisa! Level kucing berikutnya di ${formatRupiah(heroProgress.nextMilestone)}.`
              : `${masterCatStage.subtitle}`}
          </p>
          <div className="w-full h-3 rounded-full bg-pink-50 overflow-hidden border border-pink-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-300 via-pink-500 to-rose-400 transition-all duration-700"
              style={{ width: `${heroProgress.percent}%` }}
            />
          </div>
          <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onAddGoal}
              className="btn-cute px-4 py-2.5 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-semibold shadow-pastel flex items-center gap-2 disabled:opacity-60"
            >
              <span className="text-lg leading-none">+</span> Buat Celengan
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onEditInitialSavingBalance}
              className="btn-cute px-4 py-2.5 rounded-2xl bg-white hover:bg-pink-50 text-berry-700 border-2 border-pink-200 font-display font-semibold text-xs sm:text-sm flex items-center gap-1.5 disabled:opacity-60"
            >
              <span>🏦</span> Saldo Awal
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {savingGoals.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 sm:p-10 text-center space-y-3 shadow-soft">
          <div className="flex items-center justify-center gap-4">
            <GlassJarVisual
              percent={62}
              color="#ec4899"
              bgColor="#fce7f3"
              idSuffix="empty-demo"
              size="sm"
              centerLabel="Bebas"
            />
            <GrowingCatVisual
              percent={85}
              accentColor="#a855f7"
              size="sm"
              badgeLabel="LV.5"
            />
          </div>
          <h3 className="font-display text-lg font-bold text-berry-700">
            Belum ada celengan tabungan
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-pink-400 max-w-md mx-auto">
            Kamu bisa nabung bebas tanpa target sebanyak yang kamu bisa, atau pakai target tertentu. Pilih animasi <strong>Botol Kaca</strong> atau <strong>Avatar Kucing</strong> yang makin tumbuh besar tiap kamu nabung!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savingGoals.map((goal) => {
            const pal = getPaletteByIndex(goal.paletteIndex);
            const prog = computeSavingProgress(goal.currentAmount, goal.targetAmount);
            const stage = getCatGrowthStage(prog.percent);
            const goalEntries = savingEntries.filter((e) => e.goalId === goal.id).slice(0, 5);
            const isExpanded = expandedGoalId === goal.id;

            return (
              <div
                key={goal.id}
                className="glass-card rounded-3xl p-4 sm:p-5 shadow-soft border-2 flex flex-col justify-between gap-3"
                style={{ borderColor: prog.percent >= 100 ? '#fbbf24' : pal.border }}
              >
                <div className="flex items-center gap-3.5">
                  {goal.visualMode === 'jar' ? (
                    <GlassJarVisual
                      percent={prog.percent}
                      color={pal.color}
                      bgColor={pal.bg}
                      idSuffix={goal.id}
                      centerLabel={prog.jarLabel}
                    />
                  ) : (
                    <GrowingCatVisual
                      percent={prog.percent}
                      accentColor={pal.color}
                      badgeLabel={prog.hasTarget ? undefined : `LV.${stage.level}`}
                    />
                  )}

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-1.5">
                      <h3 className="font-display font-bold text-base text-berry-700 leading-snug line-clamp-2">
                        {goal.emoji} {goal.title}
                      </h3>
                      <span
                        className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{ background: pal.bg, color: pal.text }}
                      >
                        {goal.visualMode === 'jar' ? '🫙 Botol' : `LV.${stage.level}`}
                      </span>
                    </div>

                    <div>
                      <p className="font-display text-lg font-bold truncate" style={{ color: pal.text }}>
                        {formatRupiah(goal.currentAmount)}
                      </p>
                      <p className="text-[11px] font-bold text-pink-400 truncate">
                        {prog.hasTarget
                          ? `Target ${formatRupiah(goal.targetAmount)} (${prog.displayPercent}%)`
                          : prog.nextMilestone
                            ? `Nabung bebas • Next: ${formatRupiah(prog.nextMilestone)}`
                            : 'Nabung bebas • Level Maksimal ✨'}
                      </p>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-pink-50 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${prog.percent}%`, background: pal.color }}
                      />
                    </div>

                    {goal.visualMode === 'cat' && (
                      <p className="text-[10px] font-bold text-pink-500">
                        {stage.badgeEmoji} {stage.name}
                      </p>
                    )}
                    {goal.note && (
                      <p className="text-[11px] font-semibold text-pink-400 line-clamp-1">
                        {goal.note}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onOpenEntry(goal, 'deposit')}
                    className="btn-cute flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display text-xs sm:text-sm font-bold shadow-sm disabled:opacity-60"
                  >
                    + Nabung
                  </button>
                  <button
                    type="button"
                    disabled={busy || goal.currentAmount <= 0}
                    onClick={() => onOpenEntry(goal, 'withdraw')}
                    className="btn-cute px-3.5 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-bold disabled:opacity-40"
                  >
                    − Tarik
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    title="Edit celengan"
                    onClick={() => onEditGoal(goal)}
                    className="btn-cute w-9 h-9 rounded-2xl bg-pink-50 hover:bg-pink-100 text-berry-700 text-sm flex items-center justify-center shrink-0"
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    title="Hapus celengan"
                    onClick={() => onDeleteGoal(goal)}
                    className="btn-cute w-9 h-9 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-sm flex items-center justify-center shrink-0"
                  >
                    🗑️
                  </button>
                </div>

                {/* Collapsible Entry History */}
                {goalEntries.length > 0 && (
                  <div className="border-t border-pink-100 pt-2">
                    <button
                      type="button"
                      onClick={() => setExpandedGoalId(isExpanded ? null : goal.id)}
                      className="text-[11px] font-bold text-pink-500 hover:underline flex items-center gap-1"
                    >
                      <span>{isExpanded ? '▾' : '▸'}</span>
                      <span>Riwayat setor/tarik terbaru ({goalEntries.length})</span>
                    </button>
                    {isExpanded && (
                      <div className="mt-2 space-y-1.5">
                        {goalEntries.map((entry) => {
                          const plat = getPlatformMeta(entry.platform);
                          return (
                            <div
                              key={entry.id}
                              className="flex items-center justify-between text-[11px] font-bold bg-berry-50/70 px-3 py-1.5 rounded-xl"
                            >
                              <div className="min-w-0 truncate">
                                <span className="text-berry-700">{formatShortDate(entry.date)}</span>
                                <span className="text-pink-400"> • {plat.label}</span>
                                {entry.note ? <span className="text-pink-400"> • {entry.note}</span> : null}
                              </div>
                              <span
                                className={
                                  entry.action === 'deposit' ? 'text-emerald-600 shrink-0' : 'text-rose-500 shrink-0'
                                }
                              >
                                {entry.action === 'deposit' ? '+' : '−'}
                                {formatRupiah(entry.amount)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

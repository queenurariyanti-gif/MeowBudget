import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { DragEvent, useState } from 'react';
import { formatRupiah, getPaletteByIndex } from '../lib/constants';
import { Category, Transaction } from '../types/finance';
import { ItemAvatar } from './ItemAvatar';

interface CategoriesTabProps {
  categories: Category[];
  monthTransactions: Transaction[];
  onAddCategory: () => void;
  onEditCategory: (cat: Category) => void;
  onDeleteCategory: (cat: Category) => void;
  onReorderCategories: (orderedCategories: Category[]) => void;
}

export function CategoriesTab({
  categories,
  monthTransactions,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onReorderCategories,
}: CategoriesTabProps) {
  const monthExpenses = monthTransactions.filter((t) => t.type === 'expense');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const reorderByIds = (sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const sourceIndex = categories.findIndex((c) => c.id === sourceId);
    const targetIndex = categories.findIndex((c) => c.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...categories];
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    onReorderCategories(next);
  };

  const moveByOffset = (index: number, delta: number) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onReorderCategories(next);
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, catId: string) => {
    setDraggingId(catId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', catId);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, catId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverId !== catId) {
      setDragOverId(catId);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain') || draggingId || '';
    reorderByIds(sourceId, targetId);
    setDraggingId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverId(null);
  };

  return (
    <section className="space-y-4">
      <div className="glass-card rounded-3xl p-4 sm:p-5 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-berry-700 flex items-center gap-2">
            <span>🗂️</span> Kelola Kategori
          </h2>
          <p className="text-xs sm:text-sm text-pink-500 font-semibold">
            Seret kartu kategori (atau pakai tombol panah) untuk mengatur urutan, tambah gambar produk/ikon, dan atur limit budget
          </p>
        </div>
        <button
          type="button"
          onClick={onAddCategory}
          className="btn-cute px-4 py-2.5 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-semibold shadow-pastel flex items-center justify-center gap-2 shrink-0"
        >
          <span className="text-lg leading-none">+</span> Tambah Kategori
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {categories.map((cat, idx) => {
          const pal = getPaletteByIndex(cat.paletteIndex);
          const monthItems = monthExpenses.filter((t) => t.categoryId === cat.id);
          const usedThisMonth = monthItems.reduce((s, t) => s + Number(t.amount || 0), 0);
          const isDragging = draggingId === cat.id;
          const isDropTarget = dragOverId === cat.id && draggingId !== cat.id;

          return (
            <div
              key={cat.id}
              draggable
              onDragStart={(e) => handleDragStart(e, cat.id)}
              onDragOver={(e) => handleDragOver(e, cat.id)}
              onDragLeave={() => {
                if (dragOverId === cat.id) setDragOverId(null);
              }}
              onDrop={(e) => handleDrop(e, cat.id)}
              onDragEnd={handleDragEnd}
              className={`glass-card rounded-3xl p-4 shadow-soft flex flex-col justify-between gap-3 border-2 transition cursor-grab active:cursor-grabbing ${
                isDragging ? 'opacity-50 scale-[0.98]' : ''
              } ${isDropTarget ? 'ring-2 ring-pink-400 ring-offset-2 border-dashed' : ''}`}
              style={{ borderColor: isDropTarget ? pal.color : pal.border }}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="flex flex-col items-center justify-center text-pink-300 shrink-0 select-none"
                    title="Seret untuk mengubah urutan"
                  >
                    <GripVertical className="w-5 h-5" />
                    <span className="text-[10px] font-bold leading-none text-pink-400">
                      #{idx + 1}
                    </span>
                  </div>
                  <ItemAvatar
                    imageUrl={cat.imageUrl}
                    emoji={cat.emoji}
                    alt={cat.name}
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border overflow-hidden"
                    emojiClassName="text-2xl"
                    style={{ background: pal.bg, borderColor: pal.border }}
                  />
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-berry-700 truncate">
                      {cat.name}
                    </h3>
                    <p className="text-xs font-semibold text-pink-400 line-clamp-1">
                      {cat.desc || 'Belum ada keterangan'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span
                    className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                    style={{ background: pal.bg, color: pal.text }}
                  >
                    {monthItems.length} bulan ini
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      title="Geser ke atas"
                      aria-label={`Geser ${cat.name} ke atas`}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveByOffset(idx, -1);
                      }}
                      className="btn-cute w-7 h-7 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-500 flex items-center justify-center disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === categories.length - 1}
                      title="Geser ke bawah"
                      aria-label={`Geser ${cat.name} ke bawah`}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveByOffset(idx, 1);
                      }}
                      className="btn-cute w-7 h-7 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-500 flex items-center justify-center disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-bold bg-berry-50/80 px-3 py-2 rounded-2xl">
                <span className="text-pink-400">
                  Bulan ini: <strong className="text-berry-700">{formatRupiah(usedThisMonth)}</strong>
                </span>
                <span className="text-pink-400">
                  Limit:{' '}
                  <strong style={{ color: pal.text }}>
                    {Number(cat.limit) > 0 ? formatRupiah(cat.limit) : 'Bebas'}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEditCategory(cat)}
                  className="btn-cute flex-1 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-berry-700 text-xs font-bold flex items-center justify-center gap-1"
                >
                  ✏️ Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat)}
                  className="btn-cute px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold flex items-center justify-center gap-1"
                >
                  🗑️ Hapus
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

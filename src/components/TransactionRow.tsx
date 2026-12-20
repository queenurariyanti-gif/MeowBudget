import { formatRupiah, getPaletteByIndex, getPlatformMeta } from '../lib/constants';
import { Category, Transaction } from '../types/finance';
import { ItemAvatar } from './ItemAvatar';

interface TransactionRowProps {
  transaction: Transaction;
  categories: Category[];
  onClick: (tx: Transaction) => void;
}

const INCOME_PALETTE = {
  bg: '#ecfdf5',
  text: '#047857',
  border: '#a7f3d0',
  color: '#10b981',
};

export function TransactionRow({ transaction, categories, onClick }: TransactionRowProps) {
  const isIncome = transaction.type === 'income';
  const matchedCat = !isIncome
    ? categories.find((c) => c.id === transaction.categoryId)
    : undefined;

  const badgeName = isIncome ? 'Pemasukan' : matchedCat?.name || 'Lainnya';
  const badgeEmoji = isIncome ? '💰' : matchedCat?.emoji || '🐾';
  const avatarUrl = transaction.imageUrl || (!isIncome ? matchedCat?.imageUrl : '');
  const pal = isIncome ? INCOME_PALETTE : getPaletteByIndex(matchedCat?.paletteIndex ?? 0);
  const platform = getPlatformMeta(transaction.platform);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(transaction)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(transaction);
        }
      }}
      className="btn-cute flex items-center gap-3 p-3 rounded-2xl bg-berry-50/70 hover:bg-pink-50 border border-pink-100 cursor-pointer transition"
    >
      <ItemAvatar
        imageUrl={avatarUrl}
        emoji={badgeEmoji}
        alt={transaction.title}
        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border overflow-hidden"
        emojiClassName="text-xl"
        style={{ background: pal.bg, borderColor: pal.border }}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <p className="font-bold text-sm text-berry-800 truncate">{transaction.title}</p>
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
            style={{ background: pal.bg, color: pal.text }}
          >
            {badgeName}
          </span>
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 border"
            style={{ background: platform.bg, color: platform.text, borderColor: platform.border }}
          >
            {platform.emoji} {platform.label}
          </span>
        </div>
        <p className="text-[11px] font-semibold text-pink-400 truncate mt-0.5">
          {transaction.date}
          {transaction.store ? ` • ${transaction.store}` : ''}
          {transaction.note ? ` • ${transaction.note}` : ''}
        </p>
      </div>
      <div className="text-right shrink-0 pl-1">
        <p
          className={`font-display font-bold text-sm sm:text-base ${
            isIncome ? 'text-emerald-600' : 'text-berry-700'
          }`}
        >
          {isIncome ? '+' : '-'}
          {formatRupiah(transaction.amount)}
        </p>
        <p className="text-[10px] font-bold text-pink-300">Ketuk edit</p>
      </div>
    </div>
  );
}

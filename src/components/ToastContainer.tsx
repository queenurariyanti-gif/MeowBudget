import { ToastItem } from '../types/finance';

export function ToastContainer({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] flex flex-col items-center gap-2 pointer-events-none w-full max-w-sm px-4">
      {toasts.map((toast) => {
        const colorClasses =
          toast.variant === 'error'
            ? 'bg-rose-500 text-white border-rose-300'
            : toast.variant === 'success'
              ? 'bg-white text-berry-700 border-pink-300'
              : 'bg-berry-700 text-white border-pink-300';

        return (
          <div
            key={toast.id}
            className={`animate-pop pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 shadow-pastel text-xs sm:text-sm font-bold ${colorClasses}`}
          >
            <span className="text-base">{toast.emoji}</span>
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}

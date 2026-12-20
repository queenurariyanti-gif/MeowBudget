import { useEffect } from 'react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  okLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
}

export function ConfirmModal({
  open,
  title,
  message,
  okLabel,
  onCancel,
  onConfirm,
  busy = false,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-berry-900/45 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="animate-pop w-full max-w-xs bg-white rounded-3xl p-6 shadow-2xl border-2 border-pink-100 text-center space-y-3">
        <div className="text-4xl">😿</div>
        <h3 className="font-display text-lg font-bold text-berry-700">{title}</h3>
        <p className="text-xs sm:text-sm font-semibold text-pink-500 leading-relaxed">{message}</p>
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="btn-cute flex-1 py-2.5 rounded-2xl bg-pink-50 hover:bg-pink-100 text-berry-700 font-bold text-sm disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="btn-cute flex-1 py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-sm shadow-sm disabled:opacity-60"
          >
            {busy ? 'Proses...' : okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'Terjadi kendala saat menghubungkan ke database cloud.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error?.includes('Quota exceeded')) {
        friendly = 'Kuota harian database tercapai. Silakan coba lagi besok.';
      } else if (parsed?.error?.includes('permission') || parsed?.error?.includes('Missing or insufficient')) {
        friendly = 'Akses database ditolak. Pastikan kamu masuk dengan akun email yang terverifikasi.';
      }
    } catch {
      // Keep default friendly message
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('MeowBudget ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-7 max-w-sm w-full text-center space-y-4 shadow-pastel">
            <div className="text-5xl">😿</div>
            <h1 className="font-display text-xl font-bold text-berry-700">
              Meow! Ada sedikit kendala
            </h1>
            <p className="text-sm font-semibold text-pink-500 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-cute w-full py-3 rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold shadow-pastel"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

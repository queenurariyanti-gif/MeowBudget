import { CatLogo, BackgroundPaws } from './CatDecor';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  error: string | null;
}

export function AuthGate({ onSignIn, signingIn, error }: AuthGateProps) {
  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4">
      <BackgroundPaws />

      <div className="relative z-10 w-full max-w-md pt-4">
        {/* Cute Cat Ears above login card */}
        <div className="absolute top-0 left-10 w-10 h-6 bg-gradient-to-br from-pink-300 to-pink-400 rounded-t-full -rotate-12 border-2 border-white z-0 flex items-end justify-center overflow-hidden">
          <div className="w-5 h-3 bg-rose-200 rounded-t-full" />
        </div>
        <div className="absolute top-0 right-10 w-10 h-6 bg-gradient-to-bl from-pink-300 to-pink-400 rounded-t-full rotate-12 border-2 border-white z-0 flex items-end justify-center overflow-hidden">
          <div className="w-5 h-3 bg-rose-200 rounded-t-full" />
        </div>

        <div className="relative z-10 glass-card rounded-3xl p-7 sm:p-8 shadow-pastel text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <CatLogo sizeClass="w-16 h-16" />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-berry-700">
                MeowBudget <span className="text-pink-400">🐾</span>
              </h1>
              <p className="text-sm font-semibold text-pink-500 mt-1">
                Catatan Keuangan Aesthetic & Rinci
              </p>
            </div>
          </div>

          <div className="bg-berry-50/90 border border-pink-100 rounded-2xl p-4 text-left space-y-2.5 text-xs sm:text-sm font-semibold text-berry-800">
            <div className="flex items-start gap-2.5">
              <span className="text-lg leading-none">☁️</span>
              <span>Data tersimpan otomatis di database cloud yang terhubung dengan akun email Google kamu.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="text-lg leading-none">🔄</span>
              <span>Setiap perubahan langsung diperbarui otomatis secara real-time di semua perangkatmu.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="text-lg leading-none">🔒</span>
              <span>Catatan skincare, pulsa, & keuanganmu bersifat pribadi dan hanya bisa diakses akunmu.</span>
            </div>
          </div>

          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-600">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={() => void onSignIn()}
            className="btn-cute w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-pink-400 via-pink-500 to-rose-400 text-white font-display font-bold text-base shadow-pastel hover:brightness-105 flex items-center justify-center gap-3 disabled:opacity-65"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 bg-white rounded-full p-0.5 shrink-0" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            <span>{signingIn ? 'Menghubungkan akun...' : 'Masuk dengan Akun Email Google'}</span>
          </button>

          <p className="text-[11px] font-semibold text-pink-400">
            Cukup 1 klik untuk mulai mencatat keuangan estetikmu ✨
          </p>
        </div>
      </div>
    </div>
  );
}

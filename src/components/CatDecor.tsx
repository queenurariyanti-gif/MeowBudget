export function BackgroundPaws() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 opacity-20" aria-hidden="true">
      <svg className="absolute -top-6 -left-6 w-40 h-40 text-pink-300 -rotate-12" viewBox="0 0 100 100" fill="currentColor">
        <ellipse cx="50" cy="64" rx="22" ry="18" />
        <ellipse cx="26" cy="40" rx="9" ry="11" transform="rotate(-20 26 40)" />
        <ellipse cx="42" cy="28" rx="9" ry="12" transform="rotate(-6 42 28)" />
        <ellipse cx="60" cy="28" rx="9" ry="12" transform="rotate(6 60 28)" />
        <ellipse cx="75" cy="41" rx="9" ry="11" transform="rotate(20 75 41)" />
      </svg>
      <svg className="absolute top-1/3 -right-8 w-44 h-44 text-rose-300 rotate-45" viewBox="0 0 100 100" fill="currentColor">
        <ellipse cx="50" cy="64" rx="22" ry="18" />
        <ellipse cx="26" cy="40" rx="9" ry="11" transform="rotate(-20 26 40)" />
        <ellipse cx="42" cy="28" rx="9" ry="12" transform="rotate(-6 42 28)" />
        <ellipse cx="60" cy="28" rx="9" ry="12" transform="rotate(6 60 28)" />
        <ellipse cx="75" cy="41" rx="9" ry="11" transform="rotate(20 75 41)" />
      </svg>
      <svg className="absolute bottom-16 left-8 w-32 h-32 text-pink-300 rotate-12" viewBox="0 0 100 100" fill="currentColor">
        <ellipse cx="50" cy="64" rx="22" ry="18" />
        <ellipse cx="26" cy="40" rx="9" ry="11" transform="rotate(-20 26 40)" />
        <ellipse cx="42" cy="28" rx="9" ry="12" transform="rotate(-6 42 28)" />
        <ellipse cx="60" cy="28" rx="9" ry="12" transform="rotate(6 60 28)" />
        <ellipse cx="75" cy="41" rx="9" ry="11" transform="rotate(20 75 41)" />
      </svg>
    </div>
  );
}

export function CatLogo({ sizeClass = 'w-12 h-12 sm:w-14 sm:h-14' }: { sizeClass?: string }) {
  return (
    <div
      className={`relative ${sizeClass} shrink-0 rounded-2xl bg-gradient-to-br from-pink-400 to-rose-400 p-2 shadow-pastel flex items-center justify-center border-2 border-white`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full cat-ear-wiggle" fill="none">
        <path d="M14 26 L10 10 L26 18 Z" fill="#fff0f5" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
        <path d="M50 26 L54 10 L38 18 Z" fill="#fff0f5" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
        <path d="M15 22 L13 14 L22 19 Z" fill="#fda4af" />
        <path d="M49 22 L51 14 L42 19 Z" fill="#fda4af" />
        <ellipse cx="32" cy="37" rx="22" ry="19" fill="#ffffff" />
        <circle cx="24" cy="35" r="3" fill="#5c2a3e" />
        <circle cx="40" cy="35" r="3" fill="#5c2a3e" />
        <circle cx="25" cy="33.8" r="1" fill="#ffffff" />
        <circle cx="41" cy="33.8" r="1" fill="#ffffff" />
        <ellipse cx="18" cy="40" rx="3.5" ry="2" fill="#fbb6ce" />
        <ellipse cx="46" cy="40" rx="3.5" ry="2" fill="#fbb6ce" />
        <path d="M30 39 L34 39 L32 41.5 Z" fill="#f472b6" />
        <path d="M27 43 Q30 46 32 42 Q34 46 37 43" stroke="#5c2a3e" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <circle cx="45" cy="18" r="2.2" fill="#fb7185" />
        <path d="M45 18 L40 15 L40 21 Z" fill="#f43f5e" />
        <path d="M45 18 L50 15 L50 21 Z" fill="#f43f5e" />
      </svg>
    </div>
  );
}

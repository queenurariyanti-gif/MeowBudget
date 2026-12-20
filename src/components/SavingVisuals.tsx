import { getCatGrowthStage } from '../lib/constants';

interface GlassJarVisualProps {
  percent: number;
  color: string;
  bgColor: string;
  idSuffix: string;
  size?: 'sm' | 'md' | 'lg';
  centerLabel?: string;
}

export function GlassJarVisual({
  percent,
  color,
  bgColor,
  idSuffix,
  size = 'md',
  centerLabel,
}: GlassJarVisualProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  // Jar interior runs from y=40 (100%) to y=126 (0%) -> total fillable height = 86
  const fillHeight = (clamped / 100) * 86;
  const waveY = 126 - fillHeight;
  const clipId = `jar-clip-${idSuffix.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const sizeClass =
    size === 'sm' ? 'w-20 h-24' : size === 'lg' ? 'w-32 h-40' : 'w-28 h-36';

  return (
    <div className={`relative ${sizeClass} flex items-center justify-center shrink-0 select-none`}>
      <svg viewBox="0 0 110 140" className="w-full h-full drop-shadow-sm">
        <defs>
          <clipPath id={clipId}>
            <path d="M26 38 C20 38 16 44 16 52 L16 112 C16 124 25 130 36 130 L74 130 C85 130 94 124 94 112 L94 52 C94 44 90 38 84 38 Z" />
          </clipPath>
        </defs>

        {/* Celebration sparkles at 100% */}
        {clamped >= 100 && (
          <g className="animate-sparkle">
            <text x="8" y="28" fontSize="14">✨</text>
            <text x="86" y="26" fontSize="13">✨</text>
            <text x="48" y="13" fontSize="12">👑</text>
          </g>
        )}

        {/* Jar Glass Background */}
        <path
          d="M26 38 C20 38 16 44 16 52 L16 112 C16 124 25 130 36 130 L74 130 C85 130 94 124 94 112 L94 52 C94 44 90 38 84 38 Z"
          fill={bgColor}
          fillOpacity="0.6"
        />

        {/* Animated Liquid + Rising Bubbles inside Jar */}
        <g clipPath={`url(#${clipId})`}>
          {clamped > 0 && (
            <g
              style={{
                transform: `translateY(${waveY}px)`,
                transition: 'transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            >
              {/* Solid liquid body */}
              <rect x="-10" y="6" width="130" height="120" fill={color} fillOpacity="0.82" />
              {/* Undulating wave */}
              <g className="animate-jar-wave">
                <path
                  d="M0 6 Q14 0 28 6 T56 6 T84 6 T112 6 T140 6 T168 6 T196 6 T224 6 L224 18 L0 18 Z"
                  fill={color}
                  fillOpacity="0.92"
                />
                <path
                  d="M0 8 Q14 14 28 8 T56 8 T84 8 T112 8 T140 8 T168 8 T196 8 T224 8 L224 20 L0 20 Z"
                  fill="#ffffff"
                  fillOpacity="0.22"
                />
              </g>
            </g>
          )}

          {/* Rising Bubbles / Coins */}
          {clamped >= 5 && (
            <g>
              <circle
                cx="36"
                cy="118"
                r="4"
                fill="#ffffff"
                fillOpacity="0.7"
                className="animate-bubble"
              />
              <circle
                cx="64"
                cy="122"
                r="3.2"
                fill="#fef08a"
                fillOpacity="0.9"
                className="animate-bubble"
                style={{ animationDelay: '1.1s' }}
              />
              <circle
                cx="50"
                cy="114"
                r="2.6"
                fill="#ffffff"
                fillOpacity="0.8"
                className="animate-bubble"
                style={{ animationDelay: '2s' }}
              />
            </g>
          )}

          {/* Subtle golden coins settled at the bottom */}
          {clamped >= 15 && (
            <g>
              <ellipse cx="38" cy="124" rx="7" ry="3.2" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
              <ellipse cx="56" cy="125" rx="7" ry="3.2" fill="#fcd34d" stroke="#d97706" strokeWidth="1" />
              <ellipse cx="72" cy="123" rx="6.5" ry="3" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
            </g>
          )}
        </g>

        {/* Glass Outline & Gloss Highlight */}
        <path
          d="M26 38 C20 38 16 44 16 52 L16 112 C16 124 25 130 36 130 L74 130 C85 130 94 124 94 112 L94 52 C94 44 90 38 84 38 Z"
          fill="none"
          stroke="#ffffff"
          strokeWidth="4.5"
        />
        <path
          d="M26 38 C20 38 16 44 16 52 L16 112 C16 124 25 130 36 130 L74 130 C85 130 94 124 94 112 L94 52 C94 44 90 38 84 38 Z"
          fill="none"
          stroke={color}
          strokeOpacity="0.45"
          strokeWidth="2"
        />
        <path
          d="M26 52 L26 108"
          stroke="#ffffff"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
        <circle cx="26" cy="116" r="2.2" fill="#ffffff" fillOpacity="0.7" />

        {/* Jar Neck & Cork Lid */}
        <rect
          x="32"
          y="26"
          width="46"
          height="12"
          rx="5"
          fill="#ffffff"
          stroke={color}
          strokeOpacity="0.5"
          strokeWidth="2"
        />
        <rect x="36" y="16" width="38" height="12" rx="4" fill="#d9a074" stroke="#b07a52" strokeWidth="1.5" />
        {/* Cute Bow Ribbon */}
        <path
          d="M42 35 Q55 39 68 35"
          fill="none"
          stroke="#f472b6"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <ellipse cx="48" cy="37" rx="5" ry="3.5" fill="#ec4899" transform="rotate(-15 48 37)" />
        <ellipse cx="62" cy="37" rx="5" ry="3.5" fill="#ec4899" transform="rotate(15 62 37)" />
        <circle cx="55" cy="37" r="3" fill="#be185d" />

        {/* Label badge on jar */}
        <rect x="30" y="70" width="50" height="22" rx="11" fill="#ffffff" fillOpacity="0.92" />
        <text
          x="55"
          y="85"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#b31b53"
          fontFamily="Fredoka, sans-serif"
        >
          {centerLabel ?? `${Math.round(clamped)}%`}
        </text>
      </svg>
    </div>
  );
}

interface GrowingCatVisualProps {
  percent: number;
  accentColor: string;
  size?: 'sm' | 'md' | 'lg';
  badgeLabel?: string;
}

export function GrowingCatVisual({
  percent,
  accentColor,
  size = 'md',
  badgeLabel,
}: GrowingCatVisualProps) {
  const stage = getCatGrowthStage(percent);
  const lvl = stage.level;
  const sizeClass =
    size === 'sm' ? 'w-20 h-24' : size === 'lg' ? 'w-32 h-36' : 'w-28 h-32';

  // Scale grows smoothly with level from tiny baby kitten to chubby royal cat
  const scale = [0.68, 0.78, 0.88, 0.96, 1.04, 1.1][lvl - 1] ?? 0.8;
  const fur = '#fff7ed';
  const furStroke = '#f4a2b8';

  return (
    <div className={`relative ${sizeClass} flex items-center justify-center shrink-0 select-none`}>
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-sm overflow-visible">
        {/* Soft aura for high levels */}
        {lvl >= 4 && (
          <circle
            cx="60"
            cy="68"
            r={lvl >= 6 ? 48 : 42}
            fill={accentColor}
            fillOpacity={lvl >= 6 ? 0.2 : 0.12}
            className={lvl >= 6 ? 'animate-pulse' : ''}
          />
        )}

        {/* Twinkling stars/sparkles for high levels */}
        {lvl >= 5 && (
          <g className="animate-sparkle">
            <text x="10" y="34" fontSize="14">✨</text>
            <text x="94" y="32" fontSize="13">⭐</text>
          </g>
        )}
        {lvl >= 6 && (
          <g className="animate-bubble">
            <text x="12" y="92" fontSize="13">🪙</text>
            <text x="92" y="92" fontSize="13">🪙</text>
          </g>
        )}
        {lvl === 4 && (
          <text x="86" y="32" fontSize="13" className="animate-float">
            💗
          </text>
        )}

        {/* Shadow underneath */}
        <ellipse cx="60" cy="106" rx={22 + lvl * 3.5} ry="6" fill="#f9a8d4" fillOpacity="0.45" />

        {/* Cat Group scaling up by level */}
        <g
          style={{
            transform: `translate(60px, 102px) scale(${scale}) translate(-60px, -102px)`,
            transition: 'transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          {/* Tail (wags from level 3+) */}
          <path
            d={lvl === 1 ? 'M82 94 Q90 92 92 86' : 'M80 86 Q100 80 96 62'}
            fill="none"
            stroke={furStroke}
            strokeWidth="7"
            strokeLinecap="round"
            className={lvl >= 3 ? 'animate-tail-wag' : ''}
          />

          {/* Body */}
          {lvl === 1 ? (
            /* Tiny basket for baby kitten */
            <g>
              <ellipse cx="60" cy="90" rx="30" ry="15" fill="#fde68a" stroke="#f59e0b" strokeWidth="2.5" />
              <ellipse cx="60" cy="84" rx="22" ry="14" fill={fur} stroke={furStroke} strokeWidth="2.5" />
            </g>
          ) : (
            <ellipse cx="60" cy="82" rx={lvl >= 5 ? 27 : 23} ry="21" fill={fur} stroke={furStroke} strokeWidth="2.5" />
          )}

          {/* Little Paws */}
          {lvl >= 2 && (
            <g>
              <ellipse cx="48" cy="100" rx="7" ry="5" fill={fur} stroke={furStroke} strokeWidth="2" />
              <ellipse cx="72" cy="100" rx="7" ry="5" fill={fur} stroke={furStroke} strokeWidth="2" />
            </g>
          )}

          {/* Head */}
          <g className="animate-float" style={{ animationDuration: lvl >= 6 ? '2.2s' : '3.4s' }}>
            {/* Ears */}
            <path d="M36 52 L32 28 L52 42 Z" fill={fur} stroke={furStroke} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M84 52 L88 28 L68 42 Z" fill={fur} stroke={furStroke} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M39 48 L36 33 L49 43 Z" fill="#fbcfe8" />
            <path d="M81 48 L84 33 L71 43 Z" fill="#fbcfe8" />

            {/* Face circle */}
            <ellipse cx="60" cy="56" rx="26" ry="22" fill={fur} stroke={furStroke} strokeWidth="2.5" />

            {/* Blush cheeks */}
            <ellipse cx="44" cy="61" rx="5.5" ry="3.2" fill="#fda4af" fillOpacity="0.65" />
            <ellipse cx="76" cy="61" rx="5.5" ry="3.2" fill="#fda4af" fillOpacity="0.65" />

            {/* Eyes based on level */}
            {lvl === 1 ? (
              /* Sleepy baby eyes */
              <g fill="none" stroke="#6e2c44" strokeWidth="2.5" strokeLinecap="round">
                <path d="M46 56 Q50 59 54 56" />
                <path d="M66 56 Q70 59 74 56" />
              </g>
            ) : lvl >= 5 ? (
              /* Happy sparkling eyes */
              <g>
                <path d="M46 56 Q50 50 54 56" fill="none" stroke="#6e2c44" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M66 56 Q70 50 74 56" fill="none" stroke="#6e2c44" strokeWidth="2.8" strokeLinecap="round" />
              </g>
            ) : (
              /* Round kawaii eyes */
              <g>
                <circle cx="50" cy="54" r="3.6" fill="#5c2a3e" />
                <circle cx="70" cy="54" r="3.6" fill="#5c2a3e" />
                <circle cx="48.8" cy="52.6" r="1.3" fill="#ffffff" />
                <circle cx="68.8" cy="52.6" r="1.3" fill="#ffffff" />
              </g>
            )}

            {/* Nose & mouth */}
            <path d="M57 59 L63 59 L60 62 Z" fill="#fb7185" />
            <path
              d="M55 63 Q60 68 65 63"
              fill="none"
              stroke="#6e2c44"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Collar bell (level 3+) */}
            {lvl >= 3 && (
              <g>
                <path d="M42 74 Q60 80 78 74" fill="none" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />
                <circle cx="60" cy="79" r="5" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
              </g>
            )}

            {/* Pink Bow / Scarf (level 4+) */}
            {lvl === 4 && (
              <g>
                <ellipse cx="49" cy="40" rx="6" ry="4" fill="#ec4899" transform="rotate(-22 49 40)" />
                <ellipse cx="59" cy="39" rx="6" ry="4" fill="#ec4899" transform="rotate(15 59 39)" />
                <circle cx="54" cy="40" r="2.8" fill="#be185d" />
              </g>
            )}

            {/* Royal Crown (level 5+) */}
            {lvl >= 5 && (
              <path
                d="M46 36 L48 22 L55 30 L60 18 L65 30 L72 22 L74 36 Z"
                fill="#fbbf24"
                stroke="#d97706"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
          </g>
        </g>

        {/* Level pill badge */}
        <rect x="30" y="102" width="60" height="16" rx="8" fill="#ffffff" stroke="#fbcfe8" strokeWidth="1.5" />
        <text
          x="60"
          y="113"
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill="#b31b53"
          fontFamily="Fredoka, sans-serif"
        >
          {badgeLabel ?? `LV.${lvl} • ${Math.round(Math.min(999, Math.max(0, percent)))}%`}
        </text>
      </svg>
    </div>
  );
}

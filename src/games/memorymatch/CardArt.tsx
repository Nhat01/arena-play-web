import { CARD_ICONS } from './icons';

/**
 * 30 biểu tượng vector sắc nét thay cho emoji hệ thống trong Memory Match,
 * đồng bộ thứ tự với CARD_ICONS để giữ nguyên aria-label dễ đọc.
 */
export function CardArt({ kind }: { kind: number }) {
  const idx = ((kind % CARD_ICONS.length) + CARD_ICONS.length) % CARD_ICONS.length;

  return (
    <svg viewBox="0 0 64 64" className="w-[68%] h-[68%] select-none pointer-events-none drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]">
      {idx === 0 && (
        // Rocket 🚀
        <g>
          <path d="M32 7 C42 15 45 29 42 42 L22 42 C19 29 22 15 32 7 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          <path d="M32 7 C38 12 41 18 42 22 L22 22 C23 18 26 12 32 7 Z" fill="#ef4444" />
          <path d="M22 33 L13 43 L21 44 Z" fill="#ef4444" />
          <path d="M42 33 L51 43 L43 44 Z" fill="#ef4444" />
          <circle cx="32" cy="29" r="5" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
          <path d="M26 43 L32 57 L38 43 Z" fill="#f59e0b" />
          <path d="M29 43 L32 52 L35 43 Z" fill="#fef08a" />
        </g>
      )}
      {idx === 1 && (
        // Crown 👑
        <g>
          <path d="M10 44 L14 20 L25 31 L32 14 L39 31 L50 20 L54 44 Z" fill="#facc15" stroke="#b45309" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="11" y="44" width="42" height="7" rx="3" fill="#eab308" stroke="#b45309" strokeWidth="2" />
          <circle cx="32" cy="14" r="3" fill="#fde047" />
          <circle cx="24" cy="36" r="2.5" fill="#ef4444" />
          <circle cx="32" cy="34" r="3" fill="#38bdf8" />
          <circle cx="40" cy="36" r="2.5" fill="#22c55e" />
        </g>
      )}
      {idx === 2 && (
        // Lightning ⚡
        <path d="M36 6 L16 35 L30 35 L25 58 L48 27 L34 27 Z" fill="#facc15" stroke="#fef08a" strokeWidth="2.2" strokeLinejoin="round" />
      )}
      {idx === 3 && (
        // Flame 🔥
        <g>
          <path d="M33 7 C43 18 50 27 49 38 C49 49 41 56 32 56 C22 56 15 48 15 38 C15 30 20 23 23 19 C23 24 25 27 27 28 C26 20 29 12 33 7 Z" fill="#f97316" stroke="#fed7aa" strokeWidth="2" />
          <path d="M32 27 C38 33 41 38 40 45 C39 50 36 53 32 53 C27 53 24 49 24 44 C24 38 28 33 32 27 Z" fill="#fde047" />
        </g>
      )}
      {idx === 4 && (
        // Gem 💎
        <g>
          <polygon points="18,14 46,14 56,27 32,54 8,27" fill="#38bdf8" stroke="#bae6fd" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="18,14 46,14 39,27 25,27" fill="#7dd3fc" />
          <polygon points="25,27 39,27 32,54" fill="#0284c7" opacity="0.65" />
          <line x1="8" y1="27" x2="56" y2="27" stroke="#e0f2fe" strokeWidth="2" />
        </g>
      )}
      {idx === 5 && (
        // Target 🎯
        <g>
          <circle cx="32" cy="32" r="23" fill="#ef4444" stroke="#fecaca" strokeWidth="2" />
          <circle cx="32" cy="32" r="16" fill="#f8fafc" />
          <circle cx="32" cy="32" r="9.5" fill="#ef4444" />
          <circle cx="32" cy="32" r="4" fill="#facc15" />
          <line x1="52" y1="12" x2="34" y2="30" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
          <polygon points="52,12 46,12 52,18" fill="#38bdf8" />
        </g>
      )}
      {idx === 6 && (
        // Fox 🦊
        <g>
          <polygon points="13,13 26,22 15,32" fill="#ea580c" stroke="#fed7aa" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="51,13 38,22 49,32" fill="#ea580c" stroke="#fed7aa" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 29 C13 18 51 18 51 29 C51 42 40 53 32 53 C24 53 13 42 13 29 Z" fill="#f97316" />
          <path d="M16 34 C22 36 27 42 32 51 C22 48 16 42 16 34 Z" fill="#fff7ed" />
          <path d="M48 34 C42 36 37 42 32 51 C42 48 48 42 48 34 Z" fill="#fff7ed" />
          <circle cx="24" cy="31" r="2.6" fill="#0f172a" />
          <circle cx="40" cy="31" r="2.6" fill="#0f172a" />
          <circle cx="32" cy="44" r="3.2" fill="#0f172a" />
        </g>
      )}
      {idx === 7 && (
        // Octopus 🐙
        <g>
          <circle cx="32" cy="26" r="16" fill="#ec4899" stroke="#fbcfe8" strokeWidth="2" />
          <path d="M18 36 C12 44 12 52 17 53 C21 54 22 45 25 40" fill="none" stroke="#ec4899" strokeWidth="5" strokeLinecap="round" />
          <path d="M27 39 C26 48 25 55 29 55 C32 55 32 46 32 41" fill="none" stroke="#ec4899" strokeWidth="5" strokeLinecap="round" />
          <path d="M37 39 C38 48 39 55 35 55 C32 55 32 46 32 41" fill="none" stroke="#ec4899" strokeWidth="5" strokeLinecap="round" />
          <path d="M46 36 C52 44 52 52 47 53 C43 54 42 45 39 40" fill="none" stroke="#ec4899" strokeWidth="5" strokeLinecap="round" />
          <circle cx="26" cy="26" r="3" fill="#fff" />
          <circle cx="38" cy="26" r="3" fill="#fff" />
          <circle cx="26.5" cy="26" r="1.5" fill="#0f172a" />
          <circle cx="38.5" cy="26" r="1.5" fill="#0f172a" />
        </g>
      )}
      {idx === 8 && (
        // Unicorn / Magic Star Horn 🦄
        <g>
          <polygon points="35,7 27,22 39,23" fill="#facc15" stroke="#fef08a" strokeWidth="1.5" />
          <path d="M18 35 C18 24 27 19 37 21 C45 23 49 30 47 38 C46 44 40 48 33 48 L24 51 L24 44 C20 42 18 39 18 35 Z" fill="#f8fafc" stroke="#c084fc" strokeWidth="2" />
          <path d="M16 25 C12 31 12 40 18 45" fill="none" stroke="#ec4899" strokeWidth="5" strokeLinecap="round" />
          <circle cx="36" cy="30" r="2.5" fill="#0f172a" />
          <circle cx="43" cy="36" r="2.5" fill="#f472b6" opacity="0.6" />
        </g>
      )}
      {idx === 9 && (
        // Frog 🐸
        <g>
          <circle cx="21" cy="20" r="7" fill="#22c55e" stroke="#86efac" strokeWidth="2" />
          <circle cx="43" cy="20" r="7" fill="#22c55e" stroke="#86efac" strokeWidth="2" />
          <ellipse cx="32" cy="37" rx="21" ry="15" fill="#22c55e" stroke="#86efac" strokeWidth="2" />
          <ellipse cx="32" cy="42" rx="14" ry="8" fill="#bbf7d0" />
          <circle cx="21" cy="20" r="3.2" fill="#fff" />
          <circle cx="43" cy="20" r="3.2" fill="#fff" />
          <circle cx="21" cy="20" r="1.7" fill="#0f172a" />
          <circle cx="43" cy="20" r="1.7" fill="#0f172a" />
          <path d="M23 36 Q32 42 41 36" fill="none" stroke="#14532d" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {idx === 10 && (
        // Butterfly 🦋
        <g>
          <path d="M30 28 C18 11 8 15 11 29 C13 37 22 36 30 33 Z" fill="#38bdf8" stroke="#bae6fd" strokeWidth="2" />
          <path d="M34 28 C46 11 56 15 53 29 C51 37 42 36 34 33 Z" fill="#38bdf8" stroke="#bae6fd" strokeWidth="2" />
          <path d="M30 35 C20 38 14 48 21 53 C27 56 30 46 31 38 Z" fill="#818cf8" stroke="#c7d2fe" strokeWidth="1.8" />
          <path d="M34 35 C44 38 50 48 43 53 C37 56 34 46 33 38 Z" fill="#818cf8" stroke="#c7d2fe" strokeWidth="1.8" />
          <rect x="30" y="19" width="4" height="28" rx="2" fill="#0f172a" />
        </g>
      )}
      {idx === 11 && (
        // Cherry Blossom 🌸
        <g>
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="17"
              rx="8"
              ry="13"
              fill="#f472b6"
              stroke="#fbcfe8"
              strokeWidth="1.5"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="6.5" fill="#fde047" />
        </g>
      )}
      {idx === 12 && (
        // Watermelon 🍉
        <g>
          <path d="M10 24 A24 24 0 0 0 54 24 Z" fill="#16a34a" />
          <path d="M14 24 A19 19 0 0 0 50 24 Z" fill="#ef4444" stroke="#bbf7d0" strokeWidth="2.5" />
          <circle cx="24" cy="31" r="1.8" fill="#0f172a" />
          <circle cx="32" cy="35" r="1.8" fill="#0f172a" />
          <circle cx="40" cy="31" r="1.8" fill="#0f172a" />
          <circle cx="28" cy="28" r="1.6" fill="#0f172a" />
          <circle cx="36" cy="28" r="1.6" fill="#0f172a" />
        </g>
      )}
      {idx === 13 && (
        // Pizza 🍕
        <g>
          <path d="M13 18 Q32 8 51 18 L32 55 Z" fill="#facc15" stroke="#ea580c" strokeWidth="2" strokeLinejoin="round" />
          <path d="M11 18 Q32 7 53 18" fill="none" stroke="#d97706" strokeWidth="6" strokeLinecap="round" />
          <circle cx="28" cy="27" r="4" fill="#dc2626" />
          <circle cx="38" cy="30" r="3.8" fill="#dc2626" />
          <circle cx="32" cy="40" r="3.5" fill="#dc2626" />
        </g>
      )}
      {idx === 14 && (
        // Donut 🍩
        <g>
          <circle cx="32" cy="32" r="22" fill="#d97706" />
          <circle cx="32" cy="30" r="20" fill="#ec4899" />
          <circle cx="32" cy="32" r="8" fill="#0f172a" />
          <line x1="22" y1="20" x2="26" y2="22" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="39" y1="18" x2="43" y2="21" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="43" y1="33" x2="46" y2="36" stroke="#a7f3d0" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="20" y1="36" x2="23" y2="39" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {idx === 15 && (
        // Electric Guitar / Music Pick 🎸
        <g>
          <path d="M18 42 C12 36 17 26 25 27 C27 22 33 21 37 25 L49 13 L53 17 L41 29 C45 34 42 44 34 46 C27 48 22 46 18 42 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="2" />
          <circle cx="29" cy="36" r="4.5" fill="#f8fafc" />
          <line x1="46" y1="16" x2="54" y2="8" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {idx === 16 && (
        // Game Controller 🎮
        <g>
          <rect x="11" y="21" width="42" height="22" rx="11" fill="#4f46e5" stroke="#a5b4fc" strokeWidth="2" />
          <path d="M21 27 V37 M16 32 H26" stroke="#e0e7ff" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="42" cy="28" r="2.4" fill="#34d399" />
          <circle cx="47" cy="32" r="2.4" fill="#f43f5e" />
          <circle cx="42" cy="36" r="2.4" fill="#facc15" />
          <circle cx="37" cy="32" r="2.4" fill="#38bdf8" />
        </g>
      )}
      {idx === 17 && (
        // Trophy 🏆
        <g>
          <path d="M18 14 H46 V26 C46 35 39 41 32 41 C25 41 18 35 18 26 Z" fill="#facc15" stroke="#b45309" strokeWidth="2.2" />
          <path d="M18 18 H11 C11 26 14 30 18 30" fill="none" stroke="#eab308" strokeWidth="3.5" />
          <path d="M46 18 H53 C53 26 50 30 46 30" fill="none" stroke="#eab308" strokeWidth="3.5" />
          <rect x="29" y="41" width="6" height="8" fill="#eab308" />
          <rect x="21" y="49" width="22" height="6" rx="2" fill="#b45309" />
        </g>
      )}
      {idx === 18 && (
        // Star 🌟
        <polygon
          points="32,7 39,23 56,25 43,36 47,53 32,44 17,53 21,36 8,25 25,23"
          fill="#facc15"
          stroke="#fef08a"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {idx === 19 && (
        // Rainbow 🌈
        <g>
          <path d="M10 44 A22 22 0 0 1 54 44" fill="none" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
          <path d="M15 44 A17 17 0 0 1 49 44" fill="none" stroke="#facc15" strokeWidth="5" strokeLinecap="round" />
          <path d="M20 44 A12 12 0 0 1 44 44" fill="none" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" />
          <path d="M25 44 A7 7 0 0 1 39 44" fill="none" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}
      {idx === 20 && (
        // Crescent Moon 🌙
        <path
          d="M42 12 C27 13 17 25 19 39 C21 50 32 56 44 53 C34 50 29 41 30 31 C31 22 36 16 42 12 Z"
          fill="#fde047"
          stroke="#fef9c3"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {idx === 21 && (
        // Snowflake ❄️
        <g stroke="#7dd3fc" strokeWidth="3.2" strokeLinecap="round">
          <line x1="32" y1="8" x2="32" y2="56" />
          <line x1="11" y1="20" x2="53" y2="44" />
          <line x1="11" y1="44" x2="53" y2="20" />
          <circle cx="32" cy="32" r="6" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="2.5" />
        </g>
      )}
      {idx === 22 && (
        // Clover 🍀
        <g>
          <circle cx="24" cy="23" r="9.5" fill="#22c55e" stroke="#86efac" strokeWidth="1.5" />
          <circle cx="40" cy="23" r="9.5" fill="#22c55e" stroke="#86efac" strokeWidth="1.5" />
          <circle cx="24" cy="38" r="9.5" fill="#16a34a" stroke="#86efac" strokeWidth="1.5" />
          <circle cx="40" cy="38" r="9.5" fill="#16a34a" stroke="#86efac" strokeWidth="1.5" />
          <path d="M32 39 Q32 50 25 56" fill="none" stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {idx === 23 && (
        // Balloon 🎈
        <g>
          <ellipse cx="32" cy="25" rx="15" ry="18" fill="#f43f5e" stroke="#fecdd3" strokeWidth="2" />
          <ellipse cx="26" cy="18" rx="3.5" ry="6" fill="#fff" opacity="0.45" transform="rotate(-18 26 18)" />
          <polygon points="32,43 28,47 36,47" fill="#e11d48" />
          <path d="M32 47 Q35 53 29 58" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {idx === 24 && (
        // Compass 🧭
        <g>
          <circle cx="32" cy="32" r="22" fill="#1e293b" stroke="#fbbf24" strokeWidth="3.5" />
          <circle cx="32" cy="32" r="17" fill="#0f172a" />
          <polygon points="32,14 38,32 32,32" fill="#ef4444" />
          <polygon points="32,14 26,32 32,32" fill="#f87171" />
          <polygon points="32,50 38,32 32,32" fill="#e2e8f0" />
          <polygon points="32,50 26,32 32,32" fill="#94a3b8" />
          <circle cx="32" cy="32" r="3" fill="#fbbf24" />
        </g>
      )}
      {idx === 25 && (
        // Crystal Ball 🔮
        <g>
          <circle cx="32" cy="28" r="18" fill="#7c3aed" stroke="#ddd6fe" strokeWidth="2" />
          <circle cx="26" cy="21" r="5" fill="#e9d5ff" opacity="0.6" />
          <rect x="19" y="45" width="26" height="8" rx="3" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
        </g>
      )}
      {idx === 26 && (
        // Music Note 🎵
        <g>
          <path d="M25 45 V18 L49 12 V39" fill="none" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="20" cy="46" rx="7" ry="5.5" fill="#22d3ee" transform="rotate(-15 20 46)" />
          <ellipse cx="44" cy="40" rx="7" ry="5.5" fill="#22d3ee" transform="rotate(-15 44 40)" />
        </g>
      )}
      {idx === 27 && (
        // Bell 🔔
        <g>
          <path d="M20 41 C20 26 23 16 32 16 C41 16 44 26 44 41 L49 46 H15 Z" fill="#facc15" stroke="#b45309" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="13" r="3" fill="#fde047" />
          <circle cx="32" cy="50" r="4.5" fill="#d97706" />
        </g>
      )}
      {idx === 28 && (
        // Butterfly Bow / Gift 🎁
        <g>
          <rect x="14" y="25" width="36" height="27" rx="4" fill="#ef4444" stroke="#fecaca" strokeWidth="2" />
          <rect x="11" y="21" width="42" height="8" rx="3" fill="#dc2626" stroke="#fecaca" strokeWidth="1.8" />
          <rect x="29" y="21" width="6" height="31" fill="#facc15" />
          <path d="M32 21 C24 12 16 16 21 21 Z" fill="#fde047" />
          <path d="M32 21 C40 12 48 16 43 21 Z" fill="#fde047" />
        </g>
      )}
      {idx === 29 && (
        // Anchor ⚓
        <g fill="none" stroke="#60a5fa" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="32" cy="14" r="5" />
          <line x1="32" y1="19" x2="32" y2="52" />
          <line x1="21" y1="27" x2="43" y2="27" />
          <path d="M14 38 C14 49 24 54 32 54 C40 54 50 49 50 38" />
          <polyline points="11,42 14,37 19,40" />
          <polyline points="53,42 50,37 45,40" />
        </g>
      )}
    </svg>
  );
}

import { useId } from 'react';

/** 7 viên ngọc cắt mặt 3D phong cách Bejeweled Blitz. */
export function GemIcon({ kind, glowing = false }: { kind: number; glowing?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const k = ((kind - 1) % 7) + 1;
  const shineId = `gem-shine-${uid}-${k}`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-[88%] h-[88%] select-none pointer-events-none transition-transform duration-150 ${
        glowing
          ? 'scale-110 brightness-150 drop-shadow-[0_0_12px_rgba(255,255,255,0.95)]'
          : 'drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]'
      }`}
    >
      <defs>
        <radialGradient id={shineId} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      {k === 1 && (
        // Ruby (Đỏ bát giác)
        <g>
          <polygon points="20,6 44,6 58,20 58,44 44,58 20,58 6,44 6,20" fill="#dc2626" stroke="#fca5a5" strokeWidth="2.5" />
          <polygon points="22,14 42,14 50,22 50,42 42,50 22,50 14,42 14,22" fill="#ef4444" />
          <polygon points="24,18 40,18 46,24 46,40 40,46 24,46 18,40 18,24" fill="#f87171" opacity="0.65" />
        </g>
      )}
      {k === 2 && (
        // Sapphire (Xanh dương kim cương)
        <g>
          <polygon points="32,4 58,28 32,60 6,28" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2.5" />
          <polygon points="32,10 50,28 32,52 14,28" fill="#3b82f6" />
          <polygon points="32,16 42,28 32,42 22,28" fill="#bfdbfe" opacity="0.7" />
        </g>
      )}
      {k === 3 && (
        // Emerald (Xanh lá vuông bo góc)
        <g>
          <rect x="8" y="8" width="48" height="48" rx="10" fill="#15803d" stroke="#86efac" strokeWidth="2.5" />
          <rect x="15" y="15" width="34" height="34" rx="6" fill="#22c55e" />
          <polygon points="22,20 42,20 44,42 20,42" fill="#bbf7d0" opacity="0.55" />
        </g>
      )}
      {k === 4 && (
        // Topaz (Vàng lục giác)
        <g>
          <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" fill="#ca8a04" stroke="#fef08a" strokeWidth="2.5" />
          <polygon points="32,12 48,22 48,42 32,52 16,42 16,22" fill="#facc15" />
          <polygon points="32,18 41,24 41,38 32,44 23,38 23,24" fill="#fef9c3" opacity="0.7" />
        </g>
      )}
      {k === 5 && (
        // Amethyst (Tím tam giác cắt góc)
        <g>
          <polygon points="32,6 58,54 6,54" fill="#7e22ce" stroke="#e9d5ff" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="32,16 49,48 15,48" fill="#a855f7" />
          <polygon points="32,26 41,44 23,44" fill="#f3e8ff" opacity="0.65" />
        </g>
      )}
      {k === 6 && (
        // Diamond Ice (Trắng xanh băng tròn nhiều mặt)
        <g>
          <circle cx="32" cy="32" r="26" fill="#0891b2" stroke="#cffafe" strokeWidth="2.5" />
          <polygon points="32,10 50,24 44,48 20,48 14,24" fill="#22d3ee" />
          <polygon points="32,16 42,26 38,40 26,40 22,26" fill="#ecfeff" opacity="0.8" />
        </g>
      )}
      {k === 7 && (
        // Fire Amber (Cam thoi bo tròn)
        <g>
          <polygon points="32,4 54,32 32,60 10,32" fill="#c2410c" stroke="#fed7aa" strokeWidth="2.5" />
          <ellipse cx="32" cy="32" rx="14" ry="20" fill="#f97316" />
          <ellipse cx="30" cy="26" rx="6" ry="9" fill="#ffedd5" opacity="0.7" />
        </g>
      )}
      <circle cx="24" cy="20" r="5" fill={`url(#${shineId})`} opacity="0.85" />
      <path d="M18 14 L20 18 L24 20 L20 22 L18 26 L16 22 L12 20 L16 18 Z" fill="#fff" opacity="0.9" />
    </svg>
  );
}

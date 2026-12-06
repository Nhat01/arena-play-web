import { BALL_STYLES } from './balls';

interface BallOrbProps {
  color: number;
  small?: boolean;
  bouncing?: boolean;
  popping?: boolean;
  spawning?: boolean;
}

/** Viên bi thủy tinh 3D cho bàn Line 98. */
export function BallOrb({
  color,
  small = false,
  bouncing = false,
  popping = false,
  spawning = false,
}: BallOrbProps) {
  const idx = (color - 1) % BALL_STYLES.length;
  const st = BALL_STYLES[idx];
  const gid = `marble-${idx}-${small ? 's' : 'l'}`;

  if (small) {
    return (
      <svg viewBox="0 0 32 32" className="w-[38%] h-[38%] animate-pulse pointer-events-none">
        <defs>
          <radialGradient id={gid} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor={st.light} />
            <stop offset="100%" stopColor={st.mid} />
          </radialGradient>
        </defs>
        <circle cx="16" cy="16" r="13" fill={`url(#${gid})`} opacity="0.9" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-[86%] h-[86%] pointer-events-none transition-transform ${
        bouncing ? 'animate-bounce scale-105' : ''
      } ${popping ? 'animate-orb-pop' : ''} ${spawning ? 'animate-ball-spawn' : ''}`}
      style={{ filter: `drop-shadow(0 4px 6px rgba(0,0,0,0.65)) drop-shadow(0 0 6px ${st.glow})` }}
    >
      <defs>
        <radialGradient id={gid} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="18%" stopColor={st.light} />
          <stop offset="60%" stopColor={st.mid} />
          <stop offset="100%" stopColor={st.dark} />
        </radialGradient>
      </defs>
      {/* Main 3D glass marble sphere */}
      <circle cx="32" cy="32" r="28" fill={`url(#${gid})`} stroke={st.light} strokeWidth="1.2" strokeOpacity="0.55" />
      {/* Internal crystal swirl / facet band */}
      <path
        d="M14 38 C22 24, 42 44, 50 26"
        fill="none"
        stroke={st.swirl}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.32"
      />
      <path
        d="M18 44 A 22 22 0 0 0 50 34"
        fill="none"
        stroke={st.light}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.48"
      />
      {/* Glossy top-left studio light window */}
      <ellipse
        cx="23"
        cy="20"
        rx="10"
        ry="5.5"
        fill="#ffffff"
        opacity="0.78"
        transform="rotate(-32 23 20)"
      />
      <circle cx="16.5" cy="27.5" r="2.4" fill="#ffffff" opacity="0.72" />
    </svg>
  );
}

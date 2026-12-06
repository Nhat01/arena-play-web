import { E, N, S, W } from './pipe';

interface PipeSvgProps {
  baseMask: number;
  isWet: boolean;
  isSource?: boolean;
  isSink?: boolean;
}

/** Ống nước SVG với hiệu ứng dòng chảy khi đã dẫn nước. */
export function PipeSvg({ baseMask, isWet, isSource, isSink }: PipeSvgProps) {
  if (baseMask === 0) {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <rect x="16" y="16" width="68" height="68" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="4" />
        <line x1="34" y1="34" x2="66" y2="66" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
        <line x1="66" y1="34" x2="34" y2="66" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
      </svg>
    );
  }

  const arms: Array<[number, number]> = [];
  if (baseMask & N) arms.push([50, 0]);
  if (baseMask & E) arms.push([100, 50]);
  if (baseMask & S) arms.push([50, 100]);
  if (baseMask & W) arms.push([0, 50]);

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      {/* Outer metallic pipe casing */}
      {arms.map(([x, y], idx) => (
        <line
          key={`out-${idx}`}
          x1="50"
          y1="50"
          x2={x}
          y2={y}
          stroke={isWet ? '#0891b2' : '#475569'}
          strokeWidth="36"
          strokeLinecap="butt"
        />
      ))}
      <circle cx="50" cy="50" r="18" fill={isWet ? '#0891b2' : '#475569'} />

      {/* Inner pipe channel */}
      {arms.map(([x, y], idx) => (
        <line
          key={`in-${idx}`}
          x1="50"
          y1="50"
          x2={x}
          y2={y}
          stroke={isWet ? '#22d3ee' : '#1e293b'}
          strokeWidth="20"
          strokeLinecap="butt"
        />
      ))}
      <circle cx="50" cy="50" r="10" fill={isWet ? '#22d3ee' : '#1e293b'} />

      {/* Flowing water current highlight */}
      {isWet &&
        arms.map(([x, y], idx) => (
          <line
            key={`flow-${idx}`}
            x1="50"
            y1="50"
            x2={x}
            y2={y}
            stroke="#ecfeff"
            strokeWidth="7"
            strokeDasharray="10 12"
            strokeLinecap="round"
            className="animate-pipe-flow"
          />
        ))}

      {/* Metallic end flanges */}
      {arms.map(([x, y], idx) => {
        const horiz = x !== 50;
        return horiz ? (
          <rect
            key={`fl-${idx}`}
            x={x === 0 ? 0 : 90}
            y="26"
            width="10"
            height="48"
            rx="3"
            fill={isWet ? '#38bdf8' : isSource || isSink ? '#94a3b8' : '#64748b'}
          />
        ) : (
          <rect
            key={`fl-${idx}`}
            x="26"
            y={y === 0 ? 0 : 90}
            width="48"
            height="10"
            rx="3"
            fill={isWet ? '#38bdf8' : isSource || isSink ? '#94a3b8' : '#64748b'}
          />
        );
      })}
    </svg>
  );
}

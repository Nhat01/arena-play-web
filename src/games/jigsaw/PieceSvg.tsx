import { BOX, CELL, TAB } from './piece';
import type { PieceDef } from './types';

interface PieceSvgProps {
  piece: PieceDef;
  rows: number;
  cols: number;
  imageUrl: string;
  uid: string;
  scope: string;
  className?: string;
  highlight?: boolean;
  linked?: boolean;
}

/** Một mảnh ghép được cắt từ ảnh gốc bằng clipPath. */
export function PieceSvg({
  piece,
  rows,
  cols,
  imageUrl,
  uid,
  scope,
  className = '',
  highlight = false,
  linked = false,
}: PieceSvgProps) {
  const clipId = `jp-${uid}-${scope}-${piece.id}`;
  return (
    <svg viewBox={`0 0 ${BOX} ${BOX}`} className={`overflow-visible select-none ${className}`}>
      <defs>
        <clipPath id={clipId}>
          <path d={piece.path} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width={BOX} height={BOX} fill="#0f172a" />
        <image
          href={imageUrl}
          x={TAB - piece.c * CELL}
          y={TAB - piece.r * CELL}
          width={cols * CELL}
          height={rows * CELL}
          preserveAspectRatio="xMidYMid slice"
        />
      </g>
      <path
        d={piece.path}
        fill="none"
        stroke={highlight ? '#22d3ee' : linked ? 'rgba(52, 211, 153, 0.45)' : 'rgba(255,255,255,0.38)'}
        strokeWidth={highlight ? 3.5 : 1.4}
      />
    </svg>
  );
}

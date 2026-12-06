import { COLORS, SHAPES } from './pieces';
import type { PieceType } from './types';

export function MiniPiece({ type }: { type: PieceType | null }) {
  if (!type) return <div className="h-12 flex items-center justify-center text-xs text-slate-600">—</div>;
  const mat = SHAPES[type];
  const color = COLORS[type];
  return (
    <div className="flex flex-col items-center justify-center min-h-[48px]">
      {mat.map((row, r) => (
        <div key={r} className="flex">
          {row.map((cell, c) => (
            <div
              key={c}
              className="w-3.5 h-3.5 rounded-[2px] m-[1px]"
              style={{
                backgroundColor: cell ? color : 'transparent',
                boxShadow: cell ? 'inset 0 0 4px rgba(255,255,255,0.4)' : 'none',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

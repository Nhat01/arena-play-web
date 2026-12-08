import { Bomb, Flag } from 'lucide-react';

const NUM_COLORS: Record<number, string> = {
  1: 'text-sky-400',
  2: 'text-emerald-400',
  3: 'text-rose-400',
  4: 'text-indigo-400',
  5: 'text-amber-400',
  6: 'text-cyan-300',
  7: 'text-fuchsia-400',
  8: 'text-slate-300',
};

interface MinesweeperBoardProps {
  rows: number;
  cols: number;
  mineGrid: boolean[][];
  adjGrid: number[][];
  revealed: boolean[][];
  flagged: boolean[][];
  exploded: { r: number; c: number } | null;
  starter: { r: number; c: number };
  waveDepths: Map<string, number>;
  revealSeq: number;
  chordPreview: Set<string>;
  safeOpened: number;
  won: boolean;
  disabled: boolean;
  onPointerDownCell: (r: number, c: number) => void;
  onClearLongPress: () => void;
  onCellClick: (r: number, c: number) => void;
  onToggleFlag: (r: number, c: number) => void;
}

/** Lưới ô mìn với hiệu ứng 3D nổi, sóng mở lan tỏa BFS và rung nổ mìn. */
export function MinesweeperBoard({
  rows,
  cols,
  mineGrid,
  adjGrid,
  revealed,
  flagged,
  exploded,
  starter,
  waveDepths,
  revealSeq,
  chordPreview,
  safeOpened,
  won,
  disabled,
  onPointerDownCell,
  onClearLongPress,
  onCellClick,
  onToggleFlag,
}: MinesweeperBoardProps) {
  return (
    <div
      className={`w-full max-w-[540px] overflow-x-auto rounded-2xl bg-slate-950/90 border border-slate-800 p-1.5 sm:p-2.5 shadow-2xl ${
        exploded ? 'animate-shake border-rose-500/50' : ''
      }`}
    >
      <div
        className="grid gap-[2px] sm:gap-[3px] mx-auto"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          minWidth: cols > 10 ? `${cols * 31}px` : undefined,
        }}
      >
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const key = `${r},${c}`;
            const isOpen = revealed[r]?.[c];
            const isFlag = flagged[r]?.[c];
            const isMine = mineGrid[r]?.[c];
            const adj = adjGrid[r]?.[c] ?? 0;
            const isStarter = !isOpen && safeOpened === 0 && r === starter.r && c === starter.c;
            const isBoom = exploded?.r === r && exploded?.c === c;
            const showMineAfterBoom = !!exploded && isMine;
            const waveDepth = waveDepths.get(key);
            const isChordTarget = chordPreview.has(key);

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={disabled || !!exploded || won}
                aria-label={`Ô hàng ${r + 1} cột ${c + 1}${
                  isBoom
                    ? ', mìn nổ'
                    : isFlag
                      ? ', đã cắm cờ'
                      : isOpen
                        ? adj > 0
                          ? `, ${adj} mìn quanh`
                          : ', ô trống'
                        : ', chưa mở'
                }`}
                onPointerDown={() => {
                  if (disabled || exploded || won) return;
                  onPointerDownCell(r, c);
                }}
                onPointerUp={onClearLongPress}
                onPointerCancel={onClearLongPress}
                onPointerLeave={onClearLongPress}
                onClick={() => onCellClick(r, c)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onToggleFlag(r, c);
                }}
                className={`relative aspect-square rounded-[5px] sm:rounded-md font-mono font-extrabold text-xs sm:text-sm flex items-center justify-center touch-manipulation transition-colors ${
                  isBoom
                    ? 'bg-rose-600 text-white shadow-[0_0_18px_rgba(244,63,94,0.85)] z-10'
                    : showMineAfterBoom
                      ? 'bg-rose-950/85 border border-rose-500/45 text-rose-300'
                      : isOpen
                        ? 'bg-slate-900/90 border border-slate-800/80'
                        : isStarter
                          ? 'bg-emerald-500/25 border-2 border-emerald-400 cursor-pointer shadow-[0_0_12px_rgba(52,211,153,0.35)]'
                          : isChordTarget
                            ? 'bg-cyan-900/45 border border-cyan-400/75 scale-[0.95] cursor-pointer'
                            : 'bg-gradient-to-b from-slate-700/95 to-slate-800 hover:from-slate-600/90 hover:to-slate-700 border border-t-slate-500/60 border-l-slate-600/60 border-b-slate-950 border-r-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] cursor-pointer active:translate-y-[1px]'
                }`}
              >
                {isBoom && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border-2 border-rose-300 animate-blast-ring pointer-events-none"
                  />
                )}

                {showMineAfterBoom ? (
                  <Bomb className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-pop" />
                ) : isOpen ? (
                  adj > 0 ? (
                    <span
                      key={waveDepth !== undefined ? `${revealSeq}-${key}` : key}
                      style={
                        waveDepth !== undefined
                          ? { animationDelay: `${Math.min(waveDepth * 20, 220)}ms` }
                          : undefined
                      }
                      className={`${NUM_COLORS[adj] || 'text-white'} ${
                        waveDepth !== undefined ? 'animate-cell-reveal' : ''
                      }`}
                    >
                      {adj}
                    </span>
                  ) : (
                    waveDepth !== undefined && (
                      <span
                        key={`${revealSeq}-${key}`}
                        style={{ animationDelay: `${Math.min(waveDepth * 20, 220)}ms` }}
                        className="w-full h-full rounded-[4px] bg-slate-800/35 animate-cell-reveal pointer-events-none"
                      />
                    )
                  )
                ) : isFlag ? (
                  <Flag className="w-3.5 h-3.5 text-rose-400 fill-rose-400/25 animate-ball-spawn" />
                ) : null}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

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
  safeOpened: number;
  won: boolean;
  disabled: boolean;
  onPointerDownCell: (r: number, c: number) => void;
  onClearLongPress: () => void;
  onCellClick: (r: number, c: number) => void;
  onToggleFlag: (r: number, c: number) => void;
}

/** Lưới ô mìn với thao tác mở ô, cắm cờ và nhấn giữ. */
export function MinesweeperBoard({
  rows,
  cols,
  mineGrid,
  adjGrid,
  revealed,
  flagged,
  exploded,
  starter,
  safeOpened,
  won,
  disabled,
  onPointerDownCell,
  onClearLongPress,
  onCellClick,
  onToggleFlag,
}: MinesweeperBoardProps) {
  return (
    <div className="w-full max-w-[540px] overflow-x-auto rounded-2xl bg-slate-950/90 border border-slate-800 p-1.5 sm:p-2.5 shadow-2xl">
      <div
        className="grid gap-[2px] sm:gap-[3px] mx-auto"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          minWidth: cols > 10 ? `${cols * 31}px` : undefined,
        }}
      >
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const isOpen = revealed[r]?.[c];
            const isFlag = flagged[r]?.[c];
            const isMine = mineGrid[r]?.[c];
            const adj = adjGrid[r]?.[c] ?? 0;
            const isStarter = !isOpen && safeOpened === 0 && r === starter.r && c === starter.c;
            const isBoom = exploded?.r === r && exploded?.c === c;
            const showMineAfterBoom = !!exploded && isMine;

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={disabled || !!exploded || won}
                onPointerDown={() => {
                  if (disabled || exploded || won || isOpen) return;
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
                className={`aspect-square rounded-[5px] sm:rounded-md font-mono font-extrabold text-xs sm:text-sm flex items-center justify-center touch-manipulation transition ${
                  isBoom
                    ? 'bg-rose-600 text-white'
                    : showMineAfterBoom
                      ? 'bg-rose-950/80 border border-rose-500/40 text-rose-300'
                      : isOpen
                        ? 'bg-slate-900/90 border border-slate-800/80'
                        : isStarter
                          ? 'bg-emerald-500/25 border-2 border-emerald-400 animate-pulse cursor-pointer'
                          : 'bg-slate-800 hover:bg-slate-700 border border-slate-700/80 cursor-pointer active:scale-95'
                }`}
              >
                {showMineAfterBoom ? (
                  <Bomb className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : isOpen ? (
                  adj > 0 ? (
                    <span className={NUM_COLORS[adj] || 'text-white'}>{adj}</span>
                  ) : null
                ) : isFlag ? (
                  <Flag className="w-3.5 h-3.5 text-rose-400" />
                ) : null}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

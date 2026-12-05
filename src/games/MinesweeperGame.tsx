import { useEffect, useMemo, useRef, useState } from 'react';
import { Bomb, Flag, Pickaxe, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';

interface MinesweeperConfig {
  seed: number;
  rows: number;
  cols: number;
  mines: number;
  safeCells: number;
}

interface Props {
  config: MinesweeperConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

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

export function MinesweeperGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, rows, cols, mines, safeCells } = config;

  const { mineGrid, adjGrid, starter } = useMemo(() => {
    const rng = createRng(seed);
    const sr = rng.int(1, Math.max(2, rows - 1));
    const sc = rng.int(1, Math.max(2, cols - 1));

    const candidates: number[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.abs(r - sr) <= 1 && Math.abs(c - sc) <= 1) continue;
        candidates.push(r * cols + c);
      }
    }
    const chosen = new Set(rng.shuffle(candidates).slice(0, Math.min(mines, candidates.length)));
    const mGrid = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => chosen.has(r * cols + c)),
    );
    const aGrid = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        if (mGrid[r][c]) return -1;
        let cnt = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && mGrid[nr][nc]) cnt++;
          }
        }
        return cnt;
      }),
    );
    return { mineGrid: mGrid, adjGrid: aGrid, starter: { r: sr, c: sc } };
  }, [seed, rows, cols, mines]);

  const [revealed, setRevealed] = useState<boolean[][]>(() =>
    Array.from({ length: rows }, () => Array(cols).fill(false)),
  );
  const [flagged, setFlagged] = useState<boolean[][]>(() =>
    Array.from({ length: rows }, () => Array(cols).fill(false)),
  );
  const [flagMode, setFlagMode] = useState(false);
  const [exploded, setExploded] = useState<{ r: number; c: number } | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);

  useEffect(() => {
    setRevealed(Array.from({ length: rows }, () => Array(cols).fill(false)));
    setFlagged(Array.from({ length: rows }, () => Array(cols).fill(false)));
    setExploded(null);
    setFlagMode(false);
  }, [mineGrid, rows, cols]);

  const safeOpened = useMemo(() => {
    let n = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (revealed[r]?.[c] && !mineGrid[r]?.[c]) n++;
      }
    }
    return n;
  }, [revealed, mineGrid, rows, cols]);

  const flagCount = useMemo(
    () => flagged.reduce((sum, row) => sum + row.filter(Boolean).length, 0),
    [flagged],
  );

  const won = safeOpened >= safeCells && !exploded;

  useEffect(() => {
    onScoreChange(safeOpened, safeOpened / Math.max(1, safeCells));
    if (won && !disabled) {
      onFinish({ score: safeCells });
    }
  }, [safeOpened, safeCells, won, disabled, onScoreChange, onFinish]);

  function openFlood(startR: number, startC: number, rev: boolean[][], flg: boolean[][]): boolean {
    const stack = [[startR, startC]];
    while (stack.length) {
      const [r, c] = stack.pop()!;
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      if (rev[r][c] || flg[r][c]) continue;
      rev[r][c] = true;
      if (mineGrid[r][c]) return true;
      if (adjGrid[r][c] === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr !== 0 || dc !== 0) stack.push([r + dr, c + dc]);
          }
        }
      }
    }
    return false;
  }

  function toggleFlag(r: number, c: number) {
    if (disabled || exploded || won || revealed[r][c]) return;
    navigator.vibrate?.(18);
    setFlagged((prev) => {
      const next = prev.map((row) => row.slice());
      next[r][c] = !next[r][c];
      return next;
    });
  }

  function handleCellClick(r: number, c: number) {
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    if (disabled || exploded || won) return;
    if (flagMode) {
      toggleFlag(r, c);
      return;
    }
    if (flagged[r][c]) return;

    const nextRev = revealed.map((row) => row.slice());
    let hitMine = false;

    if (revealed[r][c]) {
      const need = adjGrid[r][c];
      if (need <= 0) return;
      let flagsAround = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && flagged[nr][nc]) flagsAround++;
        }
      }
      if (flagsAround !== need) return;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (openFlood(r + dr, c + dc, nextRev, flagged)) hitMine = true;
        }
      }
    } else {
      hitMine = openFlood(r, c, nextRev, flagged);
    }

    setRevealed(nextRev);
    if (hitMine) {
      setExploded({ r, c });
      let finalSafe = 0;
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          if (nextRev[i][j] && !mineGrid[i][j]) finalSafe++;
        }
      }
      onFinish({ score: finalSafe });
    }
  }

  function clearLongPress() {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-5 select-none">
      {/* Top Status */}
      <div className="w-full max-w-[540px] flex items-center justify-between gap-2 text-xs">
        <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold">
          Đã mở:{' '}
          <strong className="font-mono text-emerald-300">
            {safeOpened}/{safeCells}
          </strong>
        </span>
        <span className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-rose-300 flex items-center gap-1">
          <Bomb className="w-3.5 h-3.5" /> Còn {Math.max(0, mines - flagCount)} mìn
        </span>
      </div>

      {/* Scroll-safe responsive Board (min 30px/o cho bang lon tren mobile) */}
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
                    longPressFiredRef.current = false;
                    clearLongPress();
                    longPressTimerRef.current = window.setTimeout(() => {
                      longPressFiredRef.current = true;
                      toggleFlag(r, c);
                    }, 300);
                  }}
                  onPointerUp={clearLongPress}
                  onPointerCancel={clearLongPress}
                  onPointerLeave={clearLongPress}
                  onClick={() => handleCellClick(r, c)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    toggleFlag(r, c);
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

      {/* Mobile Thumb Mode Switch ngay duoi bang */}
      <div className="w-full max-w-[400px] grid grid-cols-2 gap-2 text-xs">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            setFlagMode(false);
          }}
          className={`py-2.5 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer transition ${
            !flagMode
              ? 'bg-cyan-600 border-cyan-400 text-white shadow'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Pickaxe className="w-4 h-4" /> Mở ô
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            setFlagMode(true);
          }}
          className={`py-2.5 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 touch-manipulation cursor-pointer transition ${
            flagMode
              ? 'bg-rose-600 border-rose-400 text-white shadow'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          }`}
        >
          <Flag className="w-4 h-4" /> Cắm cờ
        </button>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Mẹo mobile: Nhấn giữ 0.3s lên ô bất kỳ để cắm/gỡ cờ nhanh, hoặc bấm nút Cắm cờ ở dưới.
      </p>

      {won && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Quét sạch toàn bộ bãi mìn!
        </div>
      )}
    </div>
  );
}

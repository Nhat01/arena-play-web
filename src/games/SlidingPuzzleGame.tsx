import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { playClearSfx, playTapSfx, playWinSfx } from '../shared/sfx';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import {
  canSlideTile,
  countCorrectTiles,
  createSlidingBoard,
  isAdjacentToEmpty,
  isSolvedBoard,
  slideByDirection,
  slideTileAt,
} from './slidingpuzzle/logic';
import type { SlidingPuzzleProps } from './slidingpuzzle/types';

export function SlidingPuzzleGame({
  config,
  disabled,
  onScoreChange,
  onFinish,
}: SlidingPuzzleProps) {
  const totalLevels = Math.max(1, Math.min(8, Math.floor(Number(config.levels) || 3)));
  const gridSize = Math.max(3, Math.min(5, Math.floor(Number(config.gridSize) || 4)));
  const totalTiles = gridSize * gridSize - 1;

  const initialBoards = useMemo(
    () => Array.from({ length: totalLevels }, (_, i) => createSlidingBoard(config.seed, gridSize, i)),
    [config.seed, gridSize, totalLevels],
  );

  const [levelIdx, setLevelIdx] = useState(0);
  const [board, setBoard] = useState<number[]>(() => initialBoards[0]);
  const [moves, setMoves] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const didSwipeRef = useRef(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    setLevelIdx(0);
    setBoard(initialBoards[0]);
    setMoves(0);
    finishedRef.current = false;
  }, [initialBoards]);

  const levelSolved = isSolvedBoard(board);
  const clearedCount = levelIdx + (levelSolved ? 1 : 0);
  const wonAll = clearedCount >= totalLevels && levelSolved;
  const correctTiles = countCorrectTiles(board);

  const restartLevel = useCallback(() => {
    if (disabled || levelSolved) return;
    setBoard(initialBoards[levelIdx]);
    setMoves(0);
  }, [disabled, levelSolved, initialBoards, levelIdx]);

  useEffect(() => {
    const partial = levelSolved ? 1 : correctTiles / Math.max(1, totalTiles);
    const progress = Math.min(1, (levelIdx + partial) / totalLevels);
    onScoreChange(Math.min(totalLevels, clearedCount), progress);

    if (wonAll && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      playWinSfx();
      onFinish({ score: totalLevels });
    }
  }, [
    levelSolved,
    correctTiles,
    totalTiles,
    levelIdx,
    totalLevels,
    clearedCount,
    wonAll,
    disabled,
    onScoreChange,
    onFinish,
  ]);

  useEffect(() => {
    if (!levelSolved || levelIdx + 1 >= totalLevels) return;
    playClearSfx(levelIdx + 1);
    const id = window.setTimeout(() => {
      const next = levelIdx + 1;
      setLevelIdx(next);
      setBoard(initialBoards[next]);
      setMoves(0);
    }, 460);
    return () => window.clearTimeout(id);
  }, [levelSolved, levelIdx, totalLevels, initialBoards]);

  const handleSlideTile = useCallback(
    (tileIdx: number) => {
      if (disabled || levelSolved) return;
      const next = slideTileAt(board, gridSize, tileIdx);
      if (!next) return;
      playTapSfx();
      setBoard(next);
      setMoves((m) => m + 1);
    },
    [disabled, levelSolved, board, gridSize],
  );

  const handleSlideDir = useCallback(
    (dir: 'up' | 'down' | 'left' | 'right') => {
      if (disabled || levelSolved) return;
      const next = slideByDirection(board, gridSize, dir);
      if (!next) return;
      playTapSfx();
      setBoard(next);
      setMoves((m) => m + 1);
    },
    [disabled, levelSolved, board, gridSize],
  );

  useGameHotkeys({
    ArrowUp: () => handleSlideDir('up'),
    KeyW: () => handleSlideDir('up'),
    ArrowDown: () => handleSlideDir('down'),
    KeyS: () => handleSlideDir('down'),
    ArrowLeft: () => handleSlideDir('left'),
    KeyA: () => handleSlideDir('left'),
    ArrowRight: () => handleSlideDir('right'),
    KeyD: () => handleSlideDir('right'),
    KeyR: restartLevel,
  });

  const levelPct = Math.round((correctTiles / totalTiles) * 100);

  return (
    <div
      data-testid="slidingpuzzle-game"
      className="flex flex-col items-center gap-2.5 sm:gap-3.5 p-1.5 sm:p-5 select-none w-full min-w-0"
    >
      {/* Thanh trạng thái + tiến độ */}
      <div className="w-full max-w-[360px] sm:max-w-[400px] space-y-1.5 px-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <span className="text-slate-300 font-semibold">
              Màn{' '}
              <strong className="font-mono text-cyan-300">
                {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
              </strong>
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300 font-semibold">
              Đúng:{' '}
              <strong data-testid="slidingpuzzle-correct" className="font-mono text-emerald-300">
                {correctTiles}/{totalTiles}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-slate-400 font-mono text-xs">
              Bước: <strong data-testid="slidingpuzzle-moves" className="text-white">{moves}</strong>
            </span>
            <span className="font-mono font-bold text-cyan-300 text-xs">{levelPct}%</span>
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-200 rounded-full"
            style={{ width: `${levelPct}%` }}
          />
        </div>
      </div>

      {/* Bảng N×N trượt số */}
      <div
        data-testid="slidingpuzzle-board"
        onPointerDown={(e) => {
          didSwipeRef.current = false;
          touchStartRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const st = touchStartRef.current;
          touchStartRef.current = null;
          if (!st) return;
          const dx = e.clientX - st.x;
          const dy = e.clientY - st.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          didSwipeRef.current = true;
          if (Math.abs(dx) >= Math.abs(dy)) {
            handleSlideDir(dx > 0 ? 'right' : 'left');
          } else {
            handleSlideDir(dy > 0 ? 'down' : 'up');
          }
        }}
        onPointerCancel={() => {
          touchStartRef.current = null;
        }}
        className="relative w-full max-w-[360px] sm:max-w-[400px] aspect-square rounded-2xl bg-[#0e1726] border border-slate-700/75 p-2.5 sm:p-3 shadow-2xl touch-none"
      >
        <div className="relative w-full h-full">
          {/* Lưới ô chìm nền cố định N×N */}
          <div
            className="grid gap-2 w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
            }}
          >
            {board.map((val, idx) => (
              <div
                key={`slot-${idx}`}
                data-testid={val === 0 ? 'slidingpuzzle-empty' : undefined}
                className="min-w-0 min-h-0 rounded-xl bg-[#090f1c] border border-slate-800/80 shadow-inner"
              />
            ))}
          </div>

          {/* Lớp gạch số ổn định theo giá trị, trượt mượt bằng GPU transform */}
          {Array.from({ length: totalTiles }, (_, k) => k + 1).map((val) => {
            const idx = board.indexOf(val);
            if (idx < 0) return null;
            const row = Math.floor(idx / gridSize);
            const col = idx % gridSize;
            const gapPx = 8;
            const isHome = val === idx + 1;
            const isAdj = isAdjacentToEmpty(board, gridSize, idx);
            const isMovable = canSlideTile(board, gridSize, idx);

            return (
              <div
                key={`lvl-${levelIdx}-tile-${val}`}
                className="absolute top-0 left-0 will-change-transform"
                style={{
                  width: `calc((100% - ${(gridSize - 1) * gapPx}px) / ${gridSize})`,
                  height: `calc((100% - ${(gridSize - 1) * gapPx}px) / ${gridSize})`,
                  transform: `translate3d(calc(${col} * (100% + ${gapPx}px)), calc(${row} * (100% + ${gapPx}px)), 0)`,
                  transition: 'transform 145ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <button
                  type="button"
                  data-testid={`slidingpuzzle-tile-${val}`}
                  disabled={disabled || levelSolved || !isMovable}
                  aria-label={`Ô số ${val}${isHome ? ', đúng vị trí' : ''}${isMovable ? ', bấm để trượt' : ''}`}
                  onClick={() => {
                    if (didSwipeRef.current) {
                      didSwipeRef.current = false;
                      return;
                    }
                    handleSlideTile(idx);
                  }}
                  className={`w-full h-full overflow-hidden leading-none rounded-xl border-2 flex items-center justify-center font-mono font-extrabold tabular-nums transition-[transform,colors,border-color,box-shadow] duration-100 touch-manipulation ${
                    gridSize >= 5 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                  } ${
                    isAdj
                      ? 'bg-gradient-to-b from-slate-700 to-slate-800 border-cyan-400/85 text-white shadow-[0_0_12px_rgba(34,211,238,0.2)] cursor-pointer hover:from-slate-600 hover:to-slate-700 active:scale-[0.93]'
                      : isHome
                        ? 'bg-gradient-to-b from-emerald-950/80 to-slate-900 border-emerald-400/80 text-emerald-300 shadow-[inset_0_1px_0_rgba(52,211,153,0.25)]'
                        : 'bg-gradient-to-b from-slate-700/95 to-slate-800/95 border-slate-600/70 text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                  } ${isMovable && !isAdj ? 'cursor-pointer hover:border-cyan-400/50 active:scale-[0.93]' : ''}`}
                >
                  {val}
                </button>
              </div>
            );
          })}
        </div>

        {levelSolved && !wonAll && (
          <div className="pointer-events-none absolute inset-0 rounded-2xl bg-emerald-500/15 border-2 border-emerald-400 flex items-center justify-center z-20 animate-pop">
            <span className="px-4 py-1.5 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-lg">
              Xong màn {levelIdx + 1}!
            </span>
          </div>
        )}
      </div>

      {/* Gợi ý + nút Chơi lại */}
      <div className="w-full max-w-[360px] sm:max-w-[400px] flex flex-col items-center gap-2">
        <p className="text-[11px] text-slate-400 text-center">
          Chạm ô cạnh khoảng trống hoặc vuốt để trượt
        </p>
        <button
          type="button"
          onClick={restartLevel}
          disabled={disabled || levelSolved}
          className="w-full max-w-[220px] py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Chơi lại màn này
        </button>
      </div>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Xuất sắc! Đã giải xong tất cả {totalLevels} màn!
        </div>
      )}
    </div>
  );
}

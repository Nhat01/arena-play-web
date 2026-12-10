import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { playMergeSfx, playTapSfx, playWinSfx } from '../shared/sfx';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import {
  applyMove2048,
  compute2048Progress,
  createInitialGrid2048,
  getMaxTile2048,
  getTileClass2048,
  hasMoves2048,
  spawnTile2048,
} from './game2048/logic';
import type { Direction2048, Game2048Props } from './game2048/types';

export function Game2048Game({ config, disabled, onScoreChange, onFinish }: Game2048Props) {
  const gridSize = Math.max(4, Math.min(5, Math.floor(Number(config.gridSize) || 4)));
  const targetTile =
    config.targetTile != null && Number(config.targetTile) > 0
      ? Number(config.targetTile)
      : null;

  const rngRef = useRef(createRng(config.seed));
  const [grid, setGrid] = useState<number[][]>(() =>
    createInitialGrid2048(gridSize, rngRef.current),
  );
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [bestTile, setBestTile] = useState(() => getMaxTile2048(grid));
  const [mergedCells, setMergedCells] = useState<Set<string>>(() => new Set());
  const [spawnedCell, setSpawnedCell] = useState<string | null>(null);
  const [gainPop, setGainPop] = useState<{ val: number; seq: number } | null>(null);
  const [deadlocked, setDeadlocked] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const finishedRef = useRef(false);
  const gainSeqRef = useRef(0);

  const resetBoard = useCallback(() => {
    if (disabled) return;
    rngRef.current = createRng(config.seed + 17);
    const fresh = createInitialGrid2048(gridSize, rngRef.current);
    setGrid(fresh);
    setScore(0);
    setMergedCells(new Set());
    setSpawnedCell(null);
    setGainPop(null);
    setDeadlocked(false);
  }, [config.seed, disabled, gridSize]);

  useEffect(() => {
    rngRef.current = createRng(config.seed);
    const fresh = createInitialGrid2048(gridSize, rngRef.current);
    setGrid(fresh);
    setScore(0);
    setBestScore(0);
    setBestTile(getMaxTile2048(fresh));
    setMergedCells(new Set());
    setSpawnedCell(null);
    setGainPop(null);
    setDeadlocked(false);
    finishedRef.current = false;
  }, [config.seed, gridSize]);

  const currentMaxTile = getMaxTile2048(grid);
  const effectiveBestScore = Math.max(bestScore, score);
  const effectiveBestTile = Math.max(bestTile, currentMaxTile);
  const won = targetTile !== null && effectiveBestTile >= targetTile;

  useEffect(() => {
    const progress = compute2048Progress(effectiveBestTile, effectiveBestScore, targetTile);
    onScoreChange(effectiveBestScore, progress, { lines: effectiveBestTile });
    if (won && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      playWinSfx();
      onFinish({ score: effectiveBestScore, lines: effectiveBestTile });
    }
  }, [effectiveBestScore, effectiveBestTile, targetTile, won, disabled, onScoreChange, onFinish]);

  const performMove = useCallback(
    (dir: Direction2048) => {
      if (disabled || won || deadlocked) return;
      const moved = applyMove2048(grid, dir);
      if (!moved.moved) return;

      const { grid: nextGrid, spawned } = spawnTile2048(moved.grid, rngRef.current);
      const nextScore = score + moved.gained;
      const nextMax = getMaxTile2048(nextGrid);

      if (moved.gained > 0) {
        const tier = Math.max(1, Math.round(Math.log2(Math.max(4, nextMax))) - 2);
        playMergeSfx(tier);
        gainSeqRef.current += 1;
        setGainPop({ val: moved.gained, seq: gainSeqRef.current });
      } else {
        playTapSfx();
      }

      setGrid(nextGrid);
      setScore(nextScore);
      setBestScore((b) => Math.max(b, nextScore));
      setBestTile((t) => Math.max(t, nextMax));
      setMergedCells(moved.mergedCells);
      setSpawnedCell(spawned);

      if (!hasMoves2048(nextGrid)) {
        setDeadlocked(true);
      }
    },
    [disabled, won, deadlocked, grid, score],
  );

  useGameHotkeys({
    ArrowUp: () => performMove('up'),
    KeyW: () => performMove('up'),
    ArrowDown: () => performMove('down'),
    KeyS: () => performMove('down'),
    ArrowLeft: () => performMove('left'),
    KeyA: () => performMove('left'),
    ArrowRight: () => performMove('right'),
    KeyD: () => performMove('right'),
    KeyR: resetBoard,
  });

  const pct = Math.round(compute2048Progress(effectiveBestTile, effectiveBestScore, targetTile) * 100);

  return (
    <div
      data-testid="game2048-game"
      className="flex flex-col items-center gap-2.5 sm:gap-3.5 p-1.5 sm:p-5 select-none w-full min-w-0"
    >
      {/* Thanh điểm + mục tiêu + tiến độ */}
      <div className="w-full max-w-[380px] sm:max-w-[420px] space-y-1.5 px-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <span className="relative text-slate-300 font-semibold">
              Điểm:{' '}
              <strong data-testid="game2048-score" className="font-mono text-emerald-300">
                {score.toLocaleString()}
              </strong>
              {gainPop && (
                <span
                  key={gainPop.seq}
                  className="pointer-events-none absolute -top-4 left-full ml-1 font-mono text-[11px] font-extrabold text-amber-300 animate-score-float whitespace-nowrap"
                >
                  +{gainPop.val}
                </span>
              )}
            </span>
            <span className="text-slate-300 font-semibold">
              {targetTile ? 'Mục tiêu:' : 'Ô lớn nhất:'}{' '}
              <strong data-testid="game2048-max-tile" className="font-mono text-amber-300">
                {targetTile ? `${currentMaxTile}/${targetTile}` : currentMaxTile}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-cyan-300 text-xs">{pct}%</span>
            <button
              type="button"
              onClick={resetBoard}
              disabled={disabled || won}
              aria-label="Chơi lại bảng mới"
              title="Chơi lại bảng mới (Giữ điểm cao nhất)"
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 transition-all duration-200 rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Bảng 4x4 hoặc 5x5 hỗ trợ vuốt trực tiếp */}
      <div
        data-testid="game2048-board"
        onPointerDown={(e) => {
          touchStartRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const st = touchStartRef.current;
          touchStartRef.current = null;
          if (!st) return;
          const dx = e.clientX - st.x;
          const dy = e.clientY - st.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
          if (Math.abs(dx) >= Math.abs(dy)) {
            performMove(dx > 0 ? 'right' : 'left');
          } else {
            performMove(dy > 0 ? 'down' : 'up');
          }
        }}
        onPointerCancel={() => {
          touchStartRef.current = null;
        }}
        className="relative w-full max-w-[360px] sm:max-w-[400px] aspect-square rounded-2xl bg-[#0e1726] border border-slate-700/75 p-2.5 sm:p-3 shadow-2xl touch-none"
      >
        <div
          className="grid gap-2 sm:gap-2.5 w-full h-full"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
          }}
        >
          {grid.map((rowArr, r) =>
            rowArr.map((val, c) => {
              const key = `${r},${c}`;
              const isMerged = mergedCells.has(key);
              const isSpawned = spawnedCell === key;
              const fontSizeClass =
                val >= 1024
                  ? 'text-lg sm:text-2xl'
                  : val >= 128
                    ? 'text-xl sm:text-3xl'
                    : 'text-2xl sm:text-3xl';

              return (
                <div
                  key={`${r}-${c}`}
                  className={`min-w-0 min-h-0 overflow-hidden leading-none rounded-xl border flex items-center justify-center font-mono font-extrabold tabular-nums transition-colors duration-100 ${
                    val === 0
                      ? 'bg-[#121e33] border-slate-800/80'
                      : `${getTileClass2048(val)} ${fontSizeClass} ${
                          isMerged ? 'animate-tile-merge' : isSpawned ? 'animate-ball-spawn' : ''
                        }`
                  }`}
                >
                  {val > 0 ? val : null}
                </div>
              );
            }),
          )}
        </div>

        {deadlocked && !won && (
          <div className="absolute inset-0 bg-slate-950/80 rounded-2xl flex flex-col items-center justify-center gap-3 p-4 text-center z-20">
            <div className="text-base font-extrabold text-white">Hết nước đi hợp lệ!</div>
            <p className="text-xs text-slate-300">
              Điểm cao nhất ({effectiveBestScore.toLocaleString()}) và ô lớn nhất ({effectiveBestTile}) vẫn được giữ.
            </p>
            <button
              type="button"
              onClick={resetBoard}
              disabled={disabled}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer transition"
            >
              Mở bảng mới
            </button>
          </div>
        )}
      </div>

      {/* Gợi ý điều khiển & nút điều hướng gọn cho trường hợp không tiện vuốt */}
      <div className="w-full max-w-[360px] sm:max-w-[400px] flex items-center justify-between gap-2">
        <p className="text-[11px] text-slate-400">
          <span className="sm:hidden">Vuốt trên bảng để gộp số</span>
          <span className="hidden sm:inline">Phím mũi tên / WASD hoặc vuốt trên bảng</span>
        </p>
        <div className="flex items-center gap-1">
          {(
            [
              ['left', ArrowLeft, 'Trái'],
              ['up', ArrowUp, 'Lên'],
              ['down', ArrowDown, 'Xuống'],
              ['right', ArrowRight, 'Phải'],
            ] as const
          ).map(([dir, Icon, label]) => (
            <button
              key={dir}
              type="button"
              data-testid={`game2048-dir-${dir}`}
              disabled={disabled || won || deadlocked}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                e.preventDefault();
                performMove(dir);
              }}
              onClick={(e) => {
                if (e.detail === 0) performMove(dir);
              }}
              aria-label={`Trượt ${label}`}
              className="p-2 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-cyan-400/60 text-slate-300 hover:text-white active:scale-90 cursor-pointer disabled:opacity-40"
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
      </div>

      {won && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Chạm mốc {targetTile} xuất sắc!
        </div>
      )}
    </div>
  );
}

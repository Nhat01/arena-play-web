import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { playClearSfx, playTapSfx, playWinSfx } from '../shared/sfx';
import { evaluateSchulteTap, generateSchulteBoard } from './schulte/logic';
import type { SchulteGameProps } from './schulte/types';

export function SchulteGame({ config, disabled, onScoreChange, onFinish }: SchulteGameProps) {
  const totalLevels = Math.max(1, Math.min(6, Math.floor(Number(config.levels) || 2)));
  const gridSize = Math.max(4, Math.min(7, Math.floor(Number(config.gridSize) || 5)));
  const perLevelTotal = gridSize * gridSize;
  const grandTotal = totalLevels * perLevelTotal;

  const boards = useMemo(
    () =>
      Array.from({ length: totalLevels }, (_, idx) =>
        generateSchulteBoard(config.seed, gridSize, idx),
      ),
    [config.seed, gridSize, totalLevels],
  );

  const [levelIdx, setLevelIdx] = useState(0);
  const [nextTarget, setNextTarget] = useState(1);
  const [levelCleared, setLevelCleared] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [wrongVal, setWrongVal] = useState<number | null>(null);
  const [justHitVal, setJustHitVal] = useState<number | null>(null);

  const finishedRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLevelIdx(0);
    setNextTarget(1);
    setLevelCleared(false);
    setMistakes(0);
    setWrongVal(null);
    setJustHitVal(null);
    finishedRef.current = false;
  }, [boards]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const currentClearedInLevel = levelCleared ? perLevelTotal : nextTarget - 1;
  const totalTapped = levelIdx * perLevelTotal + currentClearedInLevel;
  const wonAll = totalTapped >= grandTotal;

  useEffect(() => {
    const progress = Math.min(1, totalTapped / Math.max(1, grandTotal));
    onScoreChange(totalTapped, progress);
    if (wonAll && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      playWinSfx();
      onFinish({ score: grandTotal });
    }
  }, [totalTapped, grandTotal, wonAll, disabled, onScoreChange, onFinish]);

  useEffect(() => {
    if (!levelCleared || levelIdx + 1 >= totalLevels) return;
    playClearSfx(levelIdx + 1);
    const id = window.setTimeout(() => {
      setLevelIdx((l) => l + 1);
      setNextTarget(1);
      setLevelCleared(false);
      setJustHitVal(null);
    }, 420);
    return () => window.clearTimeout(id);
  }, [levelCleared, levelIdx, totalLevels]);

  const handleCellTap = useCallback(
    (val: number) => {
      if (disabled || levelCleared || wonAll) return;
      const res = evaluateSchulteTap(val, nextTarget, gridSize);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);

      if (!res.hit) {
        setMistakes((m) => m + 1);
        setWrongVal(val);
        flashTimerRef.current = window.setTimeout(() => setWrongVal(null), 260);
        return;
      }

      playTapSfx();
      setWrongVal(null);
      setJustHitVal(val);
      flashTimerRef.current = window.setTimeout(() => setJustHitVal(null), 180);
      if (res.levelCleared) {
        setLevelCleared(true);
      } else {
        setNextTarget(res.nextTarget);
      }
    },
    [disabled, levelCleared, wonAll, nextTarget, gridSize],
  );

  const resetCurrentLevel = useCallback(() => {
    if (disabled || wonAll || levelCleared) return;
    setNextTarget(1);
    setWrongVal(null);
    setJustHitVal(null);
  }, [disabled, wonAll, levelCleared]);

  const pct = Math.round((totalTapped / Math.max(1, grandTotal)) * 100);
  const currentBoard = boards[levelIdx] ?? boards[0];

  const tileFontClass =
    gridSize >= 7
      ? 'text-base sm:text-xl'
      : gridSize >= 6
        ? 'text-lg sm:text-2xl'
        : 'text-xl sm:text-2xl';

  return (
    <div
      data-testid="schulte-game"
      className="flex flex-col items-center gap-2.5 sm:gap-3.5 p-1.5 sm:p-4 select-none w-full min-w-0"
    >
      {/* Thanh trạng thái + số mục tiêu tiếp theo */}
      <div className="w-full max-w-[368px] sm:max-w-[420px] space-y-1.5 px-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <span className="text-slate-300 font-semibold">
              Màn{' '}
              <strong className="font-mono text-cyan-300">
                {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-300 font-bold">
              Tìm số:
              <strong
                key={levelCleared ? 'done' : nextTarget}
                data-testid="schulte-target"
                className="font-mono text-base sm:text-lg text-amber-200 animate-tactile-pop inline-block"
              >
                {levelCleared ? '✓' : nextTarget}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-mono text-xs">
              Nhầm: <strong className={mistakes > 0 ? 'text-rose-300' : 'text-slate-200'}>{mistakes}</strong>
            </span>
            <span className="font-mono font-bold text-emerald-300 text-xs">{pct}%</span>
            <button
              type="button"
              onClick={resetCurrentLevel}
              disabled={disabled || wonAll || levelCleared}
              aria-label="Đếm lại màn này từ số 1"
              title="Đếm lại màn này từ số 1"
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white active:scale-90 cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-cyan-400 to-emerald-400 transition-all duration-150 rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Lưới Schulte N×N */}
      <div className="relative w-full max-w-[368px] sm:max-w-[420px] aspect-square rounded-2xl bg-[#0e1726] border border-slate-700/75 p-2 sm:p-3 shadow-2xl">
        <div
          data-testid="schulte-board"
          className="grid gap-1.5 sm:gap-2 w-full h-full"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
          }}
        >
          {currentBoard.map((val) => {
            const done = levelCleared || val < nextTarget;
            const isJustHit = justHitVal === val;
            const isWrong = wrongVal === val;

            return (
              <button
                key={val}
                type="button"
                data-testid={`schulte-cell-${val}`}
                disabled={disabled || done || levelCleared}
                aria-label={`Số ${val}${done ? ', đã bấm' : ''}`}
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse' && e.button !== 0) return;
                  e.preventDefault();
                  handleCellTap(val);
                }}
                onClick={(e) => {
                  if (e.detail === 0) handleCellTap(val);
                }}
                className={`relative min-w-0 min-h-0 overflow-hidden leading-none rounded-xl border-2 flex items-center justify-center font-mono font-extrabold tabular-nums touch-manipulation ${tileFontClass} ${
                  isWrong
                    ? 'bg-rose-500/25 border-rose-400 text-rose-200 animate-shake'
                    : done
                      ? `bg-emerald-950/35 border-emerald-500/30 text-emerald-300/45 ${
                          isJustHit ? 'animate-tactile-pop ring-2 ring-emerald-400/75 border-emerald-300/80' : ''
                        }`
                      : 'bg-gradient-to-b from-slate-700/90 to-slate-800/95 border-slate-600/75 text-white hover:border-cyan-400/80 hover:from-slate-600/90 hover:to-slate-700/95 active:scale-[0.92] cursor-pointer shadow-sm'
                }`}
              >
                {val}
                {isJustHit && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1 rounded-lg border-2 border-emerald-300/90 animate-click-ripple"
                  />
                )}
              </button>
            );
          })}
        </div>

        {levelCleared && !wonAll && (
          <div className="pointer-events-none absolute inset-0 rounded-2xl bg-emerald-500/15 border-2 border-emerald-400 flex items-center justify-center z-20 animate-pop">
            <span className="px-4 py-1.5 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-lg">
              Hoàn thành bảng {levelIdx + 1}!
            </span>
          </div>
        )}
      </div>

      {wonAll ? (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Hoàn tất {totalLevels} bảng Schulte siêu tốc!
        </div>
      ) : (
        <p className="text-[11px] text-slate-400 text-center">
          Giữ mắt ở tâm bảng và chạm nhanh các số theo thứ tự 1 → {perLevelTotal}.
        </p>
      )}
    </div>
  );
}

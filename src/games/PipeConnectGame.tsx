import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { computeWaterDistances } from './tier2Logic';
import { PipeBoard } from './pipeconnect/PipeBoard';
import { PipeHud } from './pipeconnect/PipeHud';
import { generatePipeLevel, traceWater } from './pipeconnect/pipe';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import type { PipeConnectGameProps, PipeTile } from './pipeconnect/types';

export function PipeConnectGame({ config, disabled, onScoreChange, onFinish }: PipeConnectGameProps) {
  const { seed, levels: totalLevels = 3, gridSize = 5, difficulty = 'medium' } = config;

  const levels = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: totalLevels }, () => generatePipeLevel(rng, gridSize, difficulty));
  }, [seed, totalLevels, gridSize, difficulty]);

  const [levelIdx, setLevelIdx] = useState(0);
  const currentLevel = levels[levelIdx] ?? levels[0];
  const [tiles, setTiles] = useState<PipeTile[][]>(() =>
    currentLevel.tiles.map((row) => row.map((t) => ({ ...t }))),
  );

  const finishedRef = useRef(false);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    setLevelIdx(0);
    setTiles(levels[0].tiles.map((row) => row.map((t) => ({ ...t }))));
    finishedRef.current = false;
  }, [levels]);

  const flow = useMemo(
    () => traceWater(tiles, currentLevel.size, currentLevel.sourceRow, currentLevel.sinkRow),
    [tiles, currentLevel.size, currentLevel.sourceRow, currentLevel.sinkRow],
  );

  const wetDist = useMemo(
    () => computeWaterDistances(tiles, currentLevel.size, currentLevel.sourceRow),
    [tiles, currentLevel.size, currentLevel.sourceRow],
  );

  const completedCount = levelIdx + (flow.connected ? 1 : 0);
  const wonAll = completedCount >= totalLevels && flow.connected;

  useEffect(() => {
    const wetRatio = flow.wet.size / Math.max(1, currentLevel.size * 1.5);
    const prog = Math.min(1, (levelIdx + Math.min(0.95, wetRatio)) / Math.max(1, totalLevels));
    onScoreRef.current(Math.min(totalLevels, completedCount), flow.connected && wonAll ? 1 : prog);

    if (wonAll && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      onFinishRef.current({ score: totalLevels });
    }
  }, [completedCount, flow.wet.size, flow.connected, levelIdx, currentLevel.size, totalLevels, wonAll, disabled]);

  useEffect(() => {
    if (!flow.connected || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      const nxt = levelIdx + 1;
      setLevelIdx(nxt);
      setTiles(levels[nxt].tiles.map((row) => row.map((t) => ({ ...t }))));
    }, 640);
    return () => window.clearTimeout(id);
  }, [flow.connected, levelIdx, totalLevels, levels]);

  const rotateCell = useCallback(
    (r: number, c: number) => {
      if (disabled || flow.connected || finishedRef.current) return;
      setTiles((prev) => {
        const tile = prev[r]?.[c];
        if (!tile || tile.baseMask === 0) return prev;
        return prev.map((row, ri) =>
          ri === r
            ? row.map((item, ci) => (ci === c ? { ...item, rotSteps: item.rotSteps + 1 } : item))
            : row,
        );
      });
    },
    [disabled, flow.connected],
  );

  const resetLevel = useCallback(() => {
    if (disabled || flow.connected || finishedRef.current) return;
    const level = levels[levelIdx] ?? levels[0];
    setTiles(level.tiles.map((row) => row.map((t) => ({ ...t }))));
  }, [disabled, flow.connected, levels, levelIdx]);

  useGameHotkeys({ KeyR: resetLevel });

  return (
    <div data-testid="pipeconnect-game" className="flex flex-col items-center gap-3.5 p-2 sm:p-5 select-none">
      <PipeHud
        levelIdx={levelIdx}
        totalLevels={totalLevels}
        wetCount={flow.wet.size}
        disabled={disabled}
        connected={flow.connected}
        onReset={resetLevel}
      />

      <PipeBoard
        level={currentLevel}
        tiles={tiles}
        wet={flow.wet}
        wetDist={wetDist}
        connected={flow.connected}
        wonAll={wonAll}
        levelIdx={levelIdx}
        disabled={disabled}
        onRotate={rotateCell}
      />

      <p className="text-[11px] text-slate-400 text-center">
        Chạm vào các đoạn ống để xoay 90°, dẫn dòng nước xanh từ van <strong>VÀO</strong> bên trái sang bể <strong>RA</strong> bên phải.
      </p>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Đã nối thông tất cả các đường ống nước!
        </div>
      )}
    </div>
  );
}

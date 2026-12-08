import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { VARIANT_LABEL } from './flowfree/constants';
import { FlowBoard } from './flowfree/FlowBoard';
import { FlowToolbar } from './flowfree/FlowToolbar';
import { buildCubeGeometry } from './flowfree/geometry';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import {
  ballRadiusFor,
  cellFromPoint,
  computeBridgeOverSegments,
  computeCellTint,
  extendPath,
} from './flowfree/flowHelpers';
import { cellKey, isPairConnected, sameCell } from './flowfree/pathUtils';
import { generatePuzzle, targetPairsFor } from './flowfree/puzzle';
import type {
  Cell,
  CubeFaceGeom,
  FlowFreeGameProps,
  FlowVariant,
  Point2D,
} from './flowfree/types';
import { computeActiveFlowTip, detectNewlyCompletedColors } from './tier3Logic';

export function FlowFreeGame({ config, disabled, onScoreChange, onFinish }: FlowFreeGameProps) {
  const totalLevels = Math.max(1, Math.min(8, Math.floor(Number(config.levels) || 3)));
  const variant: FlowVariant =
    config.variant === 'bridge' || config.variant === 'cube' ? config.variant : 'square';
  const maxSize = variant === 'cube' ? 4 : 8;
  const minSize = variant === 'cube' ? 2 : 5;
  const size = Math.max(
    minSize,
    Math.min(maxSize, Math.floor(Number(config.gridSize) || (variant === 'cube' ? 3 : 6))),
  );
  const difficulty = config.difficulty ?? 'medium';

  const puzzles = useMemo(() => {
    const rng = createRng(config.seed);
    const target = targetPairsFor(difficulty, size, variant);
    return Array.from({ length: totalLevels }, () => generatePuzzle(rng, size, variant, target));
  }, [config.seed, totalLevels, size, variant, difficulty]);

  const [levelIdx, setLevelIdx] = useState(0);
  const [cubeYaw, setCubeYaw] = useState(0);
  const level = puzzles[Math.min(levelIdx, puzzles.length - 1)] ?? puzzles[0]!;

  const boardGeom = useMemo(() => {
    if (level.variant === 'cube') {
      return buildCubeGeometry(level.size, cubeYaw);
    }
    const width = level.size * 100;
    const height = level.size * 100;
    return { width, height, faces: [] as CubeFaceGeom[] };
  }, [level.size, level.variant, cubeYaw]);

  const [paths, setPaths] = useState<Record<number, Cell[]>>({});
  const [drawingColor, setDrawingColor] = useState<number | null>(null);
  const [justCompletedColor, setJustCompletedColor] = useState<number | null>(null);
  const boardRef = useRef<SVGSVGElement>(null);
  const finishedRef = useRef(false);
  const prevCompletedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    setLevelIdx(0);
    setPaths({});
    setDrawingColor(null);
    setJustCompletedColor(null);
    setCubeYaw(0);
    finishedRef.current = false;
    prevCompletedRef.current = new Set();
  }, [puzzles]);

  const getCellCenter = useCallback(
    (cell: Cell): Point2D => {
      if (level.variant === 'cube' && cell.length === 3) {
        const faceGeom = boardGeom.faces[cell[0]] ?? boardGeom.faces[0];
        return faceGeom.centers[cell[1]]?.[cell[2]] ?? { x: 320, y: 260 };
      }
      return { x: cell[1] * 100 + 50, y: cell[0] * 100 + 50 };
    },
    [level.variant, boardGeom.faces],
  );

  const endpointMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of level.pairs) {
      map.set(cellKey(p.a), p.color);
      map.set(cellKey(p.b), p.color);
    }
    return map;
  }, [level]);

  const connectedPairs = useMemo(
    () => level.pairs.filter((p) => isPairConnected(p, paths[p.color])).length,
    [level, paths],
  );

  const completedColors = useMemo(
    () => new Set(level.pairs.filter((p) => isPairConnected(p, paths[p.color])).map((p) => p.color)),
    [level, paths],
  );

  useEffect(() => {
    const newly = detectNewlyCompletedColors(prevCompletedRef.current, completedColors);
    prevCompletedRef.current = new Set(completedColors);
    if (newly.length === 0) return;
    const latestColor = newly[newly.length - 1];
    setJustCompletedColor(latestColor);
    const id = window.setTimeout(() => {
      setJustCompletedColor((cur) => (cur === latestColor ? null : cur));
    }, 520);
    return () => window.clearTimeout(id);
  }, [completedColors]);

  const cellTint = useMemo(() => computeCellTint(paths, level.bridgeSet), [paths, level.bridgeSet]);

  const levelDone = connectedPairs === level.pairs.length;
  const clearedCount = levelIdx + (levelDone ? 1 : 0);
  const wonAll = levelDone && clearedCount >= totalLevels;

  const activeTipInfo = useMemo(
    () => computeActiveFlowTip(paths, level.pairs, drawingColor),
    [paths, level.pairs, drawingColor],
  );

  const clearBoard = useCallback(() => {
    if (disabled || levelDone) return;
    setPaths({});
    setDrawingColor(null);
    setJustCompletedColor(null);
    prevCompletedRef.current = new Set();
  }, [disabled, levelDone]);

  useGameHotkeys({
    KeyR: clearBoard,
    Escape: () => setDrawingColor(null),
  });

  useEffect(() => {
    const prog = Math.min(
      1,
      (levelIdx + connectedPairs / Math.max(1, level.pairs.length)) / Math.max(1, totalLevels),
    );
    onScoreChange(Math.min(totalLevels, clearedCount), prog);
  }, [clearedCount, levelIdx, connectedPairs, level.pairs.length, totalLevels, onScoreChange]);

  useEffect(() => {
    if (!wonAll || disabled || finishedRef.current) return;
    finishedRef.current = true;
    onFinish({ score: totalLevels });
  }, [wonAll, disabled, totalLevels, onFinish]);

  useEffect(() => {
    if (!levelDone || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      setLevelIdx((i) => i + 1);
      setPaths({});
      setDrawingColor(null);
      setJustCompletedColor(null);
      prevCompletedRef.current = new Set();
    }, 450);
    return () => window.clearTimeout(id);
  }, [levelDone, levelIdx, totalLevels]);

  const getCellFromPoint = useCallback(
    (clientX: number, clientY: number): Cell | null => {
      const el = boardRef.current;
      if (!el) return null;
      return cellFromPoint(clientX, clientY, el.getBoundingClientRect(), boardGeom, level);
    },
    [boardGeom, level],
  );

  const extendPathTo = useCallback(
    (color: number, cell: Cell) => {
      const targetKey = cellKey(cell);
      const epColor = endpointMap.get(targetKey);
      if (epColor && epColor !== color) return;
      setPaths((prev) => extendPath(prev, color, cell, level));
    },
    [endpointMap, level],
  );

  useEffect(() => {
    if (drawingColor === null) return;
    const onMove = (e: PointerEvent) => {
      const cell = getCellFromPoint(e.clientX, e.clientY);
      if (cell) extendPathTo(drawingColor, cell);
    };
    const onUp = () => setDrawingColor(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drawingColor, getCellFromPoint, extendPathTo]);

  function handleBoardPointerDown(clientX: number, clientY: number) {
    if (disabled || levelDone) return;
    const cell = getCellFromPoint(clientX, clientY);
    if (!cell) return;

    const epColor = endpointMap.get(cellKey(cell));
    if (epColor) {
      setPaths((prev) => ({ ...prev, [epColor]: [cell] }));
      setDrawingColor(epColor);
      return;
    }

    for (const [kStr, arr] of Object.entries(paths)) {
      const k = Number(kStr);
      const hit = arr.findIndex((p) => sameCell(p, cell));
      if (hit >= 0) {
        setPaths((prev) => ({ ...prev, [k]: arr.slice(0, hit + 1) }));
        setDrawingColor(k);
        return;
      }
    }
  }

  const isCube = level.variant === 'cube';
  const ballRad = ballRadiusFor(isCube, level.size);

  const bridgeOverSegments = useMemo(
    () => computeBridgeOverSegments(level, paths, completedColors),
    [level, paths, completedColors],
  );

  return (
    <div data-testid="flowfree-game" className="flex flex-col items-center gap-3.5 p-2 sm:p-5 select-none">
      <FlowToolbar
        levelIdx={levelIdx}
        totalLevels={totalLevels}
        connectedPairs={connectedPairs}
        pairCount={level.pairs.length}
        variantLabel={VARIANT_LABEL[level.variant]}
        isCube={isCube}
        disabled={disabled}
        levelDone={levelDone}
        onRotateCube={() => setCubeYaw((y) => (y + 1) % 3)}
        onClear={clearBoard}
      />

      {/* Board */}
      <div className="relative w-full max-w-[500px]">
        <div className="rounded-3xl bg-[#050811] border-2 border-slate-700/80 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden">
          <FlowBoard
            level={level}
            boardGeom={boardGeom}
            paths={paths}
            cellTint={cellTint}
            completedColors={completedColors}
            drawingColor={drawingColor}
            justCompletedColor={justCompletedColor}
            targetHighlightKey={activeTipInfo?.targetCell ? cellKey(activeTipInfo.targetCell) : null}
            isCube={isCube}
            ballRad={ballRad}
            bridgeOverSegments={bridgeOverSegments}
            getCellCenter={getCellCenter}
            boardRef={boardRef}
            onPointerDown={handleBoardPointerDown}
          />
        </div>

        {levelDone && !wonAll && (
          <div className="absolute inset-0 rounded-3xl bg-slate-950/70 flex items-center justify-center pointer-events-none animate-pop">
            <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5 tabular-nums">
              <Sparkles className="w-4 h-4" /> Qua màn {levelIdx + 1}!
            </div>
          </div>
        )}
      </div>

      <p className="text-[11px] text-slate-400 text-center max-w-md">
        {level.variant === 'cube'
          ? 'Kéo nối các cặp chấm cùng màu đi qua các mặt và cạnh của khối lập phương; bấm "Xoay khối" để đổi góc nhìn.'
          : level.variant === 'bridge'
            ? 'Kéo nối các cặp chấm cùng màu. Ô cầu vượt cho phép 1 đường đi ngang trên cầu và 1 đường đi dọc dưới gầm cầu giao nhau.'
            : 'Chạm và kéo từ chấm tròn màu này sang chấm tròn cùng màu mà không cắt đường màu khác.'}
      </p>

      {wonAll && (
        <div className="inline-flex items-center gap-2 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Đã nối hoàn hảo toàn bộ các màn!
        </div>
      )}
    </div>
  );
}

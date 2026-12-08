import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { ConnectDotsBoard } from './connectdots/ConnectDotsBoard';
import { ConnectDotsToolbar } from './connectdots/ConnectDotsToolbar';
import { generateHamiltonianPuzzle, sameCell } from './connectdots/puzzle';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import type { Cell, ConnectDotsGameProps } from './connectdots/types';
import { computeActiveFlowTip, detectNewlyCompletedColors } from './tier3Logic';

export function ConnectDotsGame({ config, disabled, onScoreChange, onFinish }: ConnectDotsGameProps) {
  const { seed, levels: totalLevels, gridSize = 6, difficulty = 'medium' } = config;

  const puzzles = useMemo(() => {
    const rng = createRng(seed);
    const pairTarget =
      difficulty === 'easy'
        ? Math.max(4, gridSize - 1)
        : difficulty === 'extreme'
          ? Math.min(8, gridSize + 1)
          : gridSize;
    return Array.from({ length: totalLevels }, () => generateHamiltonianPuzzle(rng, gridSize, pairTarget));
  }, [seed, totalLevels, gridSize, difficulty]);

  const [levelIdx, setLevelIdx] = useState(0);
  const level = puzzles[levelIdx] ?? puzzles[0];
  const [paths, setPaths] = useState<Record<number, Cell[]>>({});
  const [drawingColor, setDrawingColor] = useState<number | null>(null);
  const [justCompletedColor, setJustCompletedColor] = useState<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const prevCompletedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    setLevelIdx(0);
    setPaths({});
    setDrawingColor(null);
    setJustCompletedColor(null);
    prevCompletedRef.current = new Set();
  }, [puzzles]);

  const endpointMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of level.pairs) {
      map.set(`${p.a[0]},${p.a[1]}`, p.color);
      map.set(`${p.b[0]},${p.b[1]}`, p.color);
    }
    return map;
  }, [level]);

  const completedColors = useMemo(() => {
    const s = new Set<number>();
    for (const p of level.pairs) {
      const line = paths[p.color];
      if (!line || line.length < 2) continue;
      const first = line[0];
      const last = line[line.length - 1];
      if ((sameCell(first, p.a) && sameCell(last, p.b)) || (sameCell(first, p.b) && sameCell(last, p.a))) {
        s.add(p.color);
      }
    }
    return s;
  }, [level, paths]);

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

  const connectedPairs = completedColors.size;
  const levelDone = connectedPairs === level.pairs.length;
  const clearedCount = levelIdx + (levelDone ? 1 : 0);
  const wonAll = clearedCount >= totalLevels && levelDone;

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

  const filledCellsCount = useMemo(() => {
    const seen = new Set<string>();
    for (const arr of Object.values(paths)) {
      if (!arr) continue;
      for (const [r, c] of arr) seen.add(`${r},${c}`);
    }
    return seen.size;
  }, [paths]);
  const coveragePct = Math.round((filledCellsCount / (level.size * level.size)) * 100);

  const activeTipInfo = useMemo(
    () => computeActiveFlowTip(paths, level.pairs, drawingColor),
    [paths, level.pairs, drawingColor],
  );

  useEffect(() => {
    const prog = Math.min(
      1,
      (levelIdx + connectedPairs / Math.max(1, level.pairs.length)) / Math.max(1, totalLevels),
    );
    onScoreChange(Math.min(totalLevels, clearedCount), prog);
    if (wonAll && !disabled) {
      onFinish({ score: totalLevels });
    }
  }, [clearedCount, levelIdx, connectedPairs, level.pairs.length, totalLevels, wonAll, disabled, onScoreChange, onFinish]);

  useEffect(() => {
    if (!levelDone || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      setLevelIdx((i) => i + 1);
      setPaths({});
      setDrawingColor(null);
      setJustCompletedColor(null);
      prevCompletedRef.current = new Set();
    }, 440);
    return () => clearTimeout(id);
  }, [levelDone, levelIdx, totalLevels]);

  const getCellFromPoint = useCallback(
    (clientX: number, clientY: number): Cell | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
        return null;
      }
      const c = Math.floor(((clientX - rect.left) / rect.width) * level.size);
      const r = Math.floor(((clientY - rect.top) / rect.height) * level.size);
      if (r < 0 || r >= level.size || c < 0 || c >= level.size) return null;
      return [r, c];
    },
    [level.size],
  );

  const extendPathTo = useCallback(
    (color: number, cell: Cell) => {
      const epColor = endpointMap.get(`${cell[0]},${cell[1]}`);
      if (epColor && epColor !== color) return;

      setPaths((prev) => {
        const cur = prev[color] ?? [];
        if (cur.length === 0) return prev;
        const tip = cur[cur.length - 1];
        if (sameCell(tip, cell)) return prev;

        // Backtrack nếu kéo lùi lại trên chính đường đang vẽ
        const existingIdx = cur.findIndex((p) => sameCell(p, cell));
        if (existingIdx >= 0) {
          return { ...prev, [color]: cur.slice(0, existingIdx + 1) };
        }

        // Nếu đầu dây đã nối tới đích kia rồi thì không vẽ dài thêm nữa
        const pair = level.pairs.find((p) => p.color === color);
        if (pair && cur.length >= 2) {
          const start = cur[0];
          const isCompletedTip =
            (sameCell(start, pair.a) && sameCell(tip, pair.b)) ||
            (sameCell(start, pair.b) && sameCell(tip, pair.a));
          if (isCompletedTip) return prev;
        }

        // Phải kề cạnh theo 4 hướng
        if (Math.abs(tip[0] - cell[0]) + Math.abs(tip[1] - cell[1]) !== 1) {
          return prev;
        }

        // Cắt đường màu khác nếu đi ngang qua
        const next: Record<number, Cell[]> = { ...prev };
        for (const [kStr, arr] of Object.entries(next)) {
          const k = Number(kStr);
          if (k === color || !arr) continue;
          const hit = arr.findIndex((p) => sameCell(p, cell));
          if (hit >= 0) {
            next[k] = arr.slice(0, hit);
          }
        }
        next[color] = [...cur, cell];
        return next;
      });
    },
    [endpointMap, level.pairs],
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
    const epColor = endpointMap.get(`${cell[0]},${cell[1]}`);
    if (epColor) {
      setPaths((prev) => ({ ...prev, [epColor]: [cell] }));
      setDrawingColor(epColor);
      return;
    }
    // Tiếp tục kéo từ một ô nằm trên đường có sẵn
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

  return (
    <div data-testid="connectdots-game" className="flex flex-col items-center gap-3.5 p-2 sm:p-5 select-none">
      <ConnectDotsToolbar
        levelIdx={levelIdx}
        totalLevels={totalLevels}
        connectedPairs={connectedPairs}
        pairCount={level.pairs.length}
        coveragePct={coveragePct}
        disabled={disabled}
        levelDone={levelDone}
        onClear={clearBoard}
      />

      <ConnectDotsBoard
        boardRef={boardRef}
        level={level}
        levelIdx={levelIdx}
        paths={paths}
        drawingColor={drawingColor}
        completedColors={completedColors}
        justCompletedColor={justCompletedColor}
        targetHighlightCell={activeTipInfo?.targetCell as Cell | null ?? null}
        levelDone={levelDone}
        wonAll={wonAll}
        onPointerDown={handleBoardPointerDown}
      />

      <p className="text-[11px] text-slate-400 text-center">
        Chạm và kéo từ chấm tròn màu này sang chấm tròn cùng màu mà không cắt đường màu khác.
      </p>

      {wonAll && (
        <div className="inline-flex items-center gap-2 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Đã nối hoàn hảo toàn bộ các màn!
        </div>
      )}
    </div>
  );
}

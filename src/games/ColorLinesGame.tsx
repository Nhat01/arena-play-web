import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRng } from '../shared/rng';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import { ColorLinesBoard } from './colorlines/ColorLinesBoard';
import { ColorLinesHud } from './colorlines/ColorLinesHud';
import { findBallPath, findLines, pickUpcomingSpawns } from './colorlines/logic';
import type { ColorLinesGameProps, FlyingBall, Pos, SpawnItem } from './colorlines/types';
import { computeColorLinesPreviewPath } from './tier3Logic';

export function ColorLinesGame({ config, disabled, onScoreChange, onFinish }: ColorLinesGameProps) {
  const { seed, size = 9, colors = 7, minLine = 5, targetScore = null } = config;
  const rngRef = useRef(createRng(seed));

  const initState = useMemo(() => {
    const rng = createRng(seed);
    const g = Array.from({ length: size }, () => Array(size).fill(0));
    const startBalls = pickUpcomingSpawns(rng, g, colors, 5);
    for (const s of startBalls) g[s.r][s.c] = s.color;
    const nextSpawns = pickUpcomingSpawns(rng, g, colors, 3);
    return { g, nextSpawns, rng };
  }, [seed, size, colors]);

  const [grid, setGrid] = useState<number[][]>(initState.g);
  const [spawns, setSpawns] = useState<SpawnItem[]>(initState.nextSpawns);
  const [selected, setSelected] = useState<Pos | null>(null);
  const [hoverCell, setHoverCell] = useState<Pos | null>(null);
  const [blockedCell, setBlockedCell] = useState<string | null>(null);
  const [animating, setAnimating] = useState(false);
  const [flyingBall, setFlyingBall] = useState<FlyingBall | null>(null);
  const [poppingKeys, setPoppingKeys] = useState<Set<string>>(new Set());
  const [spawnedKeys, setSpawnedKeys] = useState<Set<string>>(new Set());
  const [score, setScore] = useState(0);
  const [scorePop, setScorePop] = useState<string | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const scoreRef = useRef(0);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number>(0);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
      timersRef.current = [];
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rngRef.current = initState.rng;
    setGrid(initState.g.map((r) => r.slice()));
    setSpawns(initState.nextSpawns);
    setSelected(null);
    setHoverCell(null);
    setBlockedCell(null);
    setAnimating(false);
    setFlyingBall(null);
    setPoppingKeys(new Set());
    setSpawnedKeys(new Set());
    setScore(0);
    scoreRef.current = 0;
    setScorePop(null);
    setGameOver(false);
  }, [initState]);

  useGameHotkeys({
    Escape: () => setSelected(null),
  });

  const addPoints = useCallback(
    (clearedCount: number) => {
      if (clearedCount <= 0) return false;
      const pts = 10 + Math.max(0, clearedCount - minLine) * 5;
      const nextScore = scoreRef.current + pts;
      scoreRef.current = nextScore;
      setScore(nextScore);
      setScorePop(`+${pts}`);
      schedule(() => setScorePop(null), 900);

      const denom = targetScore ?? 200;
      onScoreRef.current(nextScore, Math.min(1, nextScore / denom));

      if (targetScore != null && nextScore >= targetScore && !disabledRef.current) {
        setGameOver(true);
        onFinishRef.current({ score: nextScore });
        return true;
      }
      return false;
    },
    [minLine, targetScore, schedule],
  );

  function finishTurnAfterMove(boardAfterMove: number[][]) {
    // Kiểm tra có tạo thành hàng >= minLine sau khi di chuyển không
    const matched = findLines(boardAfterMove, minLine);
    if (matched.size > 0) {
      setPoppingKeys(matched);
      schedule(() => {
        const cleared = boardAfterMove.map((row) => row.slice());
        for (const k of matched) {
          const [mr, mc] = k.split(',').map(Number);
          cleared[mr][mc] = 0;
        }
        setPoppingKeys(new Set());
        setGrid(cleared);
        // Giữ nguyên 3 viên spawn cho lượt sau khi đã ăn điểm
        const updatedSpawns = spawns.map((sp) => {
          if (cleared[sp.r][sp.c] === 0) return sp;
          const alt = pickUpcomingSpawns(rngRef.current, cleared, colors, 1)[0];
          return alt ? { ...alt, color: sp.color } : sp;
        });
        setSpawns(updatedSpawns);
        addPoints(matched.size);
        setAnimating(false);
      }, 240);
      return;
    }

    // Không ăn điểm -> mọc 3 viên bi dự báo lên bàn với hiệu ứng spawn
    const withSpawns = boardAfterMove.map((row) => row.slice());
    const freshSet = new Set<string>();
    for (const sp of spawns) {
      if (withSpawns[sp.r][sp.c] === 0) {
        withSpawns[sp.r][sp.c] = sp.color;
        freshSet.add(`${sp.r},${sp.c}`);
      } else {
        const alt = pickUpcomingSpawns(rngRef.current, withSpawns, colors, 1)[0];
        if (alt) {
          withSpawns[alt.r][alt.c] = sp.color;
          freshSet.add(`${alt.r},${alt.c}`);
        }
      }
    }
    setGrid(withSpawns);
    setSpawnedKeys(freshSet);

    const spawnedMatches = findLines(withSpawns, minLine);
    if (spawnedMatches.size > 0) {
      schedule(() => {
        setSpawnedKeys(new Set());
        setPoppingKeys(spawnedMatches);
        schedule(() => {
          const cleared = withSpawns.map((row) => row.slice());
          for (const k of spawnedMatches) {
            const [mr, mc] = k.split(',').map(Number);
            cleared[mr][mc] = 0;
          }
          setPoppingKeys(new Set());
          setGrid(cleared);
          const nextPreview = pickUpcomingSpawns(rngRef.current, cleared, colors, 3);
          setSpawns(nextPreview);
          addPoints(spawnedMatches.size);
          setAnimating(false);
        }, 230);
      }, 220);
      return;
    }

    const nextPreview = pickUpcomingSpawns(rngRef.current, withSpawns, colors, 3);
    setSpawns(nextPreview);

    schedule(() => setSpawnedKeys(new Set()), 300);

    // Kiểm tra hết ô trống
    const hasEmpty = withSpawns.some((row) => row.some((cell) => cell === 0));
    if (!hasEmpty) {
      setGameOver(true);
      onFinishRef.current({ score: scoreRef.current });
    }
    setAnimating(false);
  }

  function handleCellPress(r: number, c: number) {
    if (disabled || gameOver || animating) return;
    const val = grid[r][c];
    if (val > 0) {
      if (selected && selected[0] === r && selected[1] === c) {
        setSelected(null);
      } else {
        setSelected([r, c]);
      }
      return;
    }

    if (!selected) return;
    const path = findBallPath(grid, selected, [r, c]);
    if (!path) {
      const k = `${r},${c}`;
      setBlockedCell(k);
      schedule(() => setBlockedCell((cur) => (cur === k ? null : cur)), 320);
      return;
    }

    const movingColor = grid[selected[0]][selected[1]];
    setSelected(null);
    setHoverCell(null);
    setAnimating(true);

    // Nhấc viên bi khỏi ô xuất phát và lướt mượt 60fps bằng requestAnimationFrame dọc theo đường BFS
    const baseGrid = grid.map((row) => row.slice());
    baseGrid[path[0][0]][path[0][1]] = 0;
    setGrid(baseGrid);
    setFlyingBall({ r: path[0][0], c: path[0][1], color: movingColor });

    const segments = Math.max(1, path.length - 1);
    const totalMs = Math.min(340, Math.max(130, segments * 28));
    let startTs: number | null = null;

    const animateGlide = (ts: number) => {
      if (startTs === null) startTs = ts;
      const elapsed = ts - startTs;
      const rawT = Math.min(1, elapsed / totalMs);
      // Smooth ease-in-out
      const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      const exactIdx = t * segments;
      const i0 = Math.min(segments - 1, Math.floor(exactIdx));
      const frac = exactIdx - i0;
      const [r0, c0] = path[i0];
      const [r1, c1] = path[i0 + 1];
      setFlyingBall({
        r: r0 + (r1 - r0) * frac,
        c: c0 + (c1 - c0) * frac,
        color: movingColor,
      });

      if (rawT < 1) {
        rafRef.current = window.requestAnimationFrame(animateGlide);
      } else {
        rafRef.current = 0;
        setFlyingBall(null);
        const finalGrid = baseGrid.map((row) => row.slice());
        finalGrid[r][c] = movingColor;
        setGrid(finalGrid);
        finishTurnAfterMove(finalGrid);
      }
    };

    rafRef.current = window.requestAnimationFrame(animateGlide);
  }

  const spawnMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of spawns) m.set(`${s.r},${s.c}`, s.color);
    return m;
  }, [spawns]);

  const previewPath = useMemo(() => {
    if (animating || gameOver || disabled) return [];
    return computeColorLinesPreviewPath(grid, selected, hoverCell);
  }, [animating, gameOver, disabled, grid, selected, hoverCell]);

  const previewColor = selected ? grid[selected[0]]?.[selected[1]] ?? 0 : 0;

  return (
    <div data-testid="colorlines-game" className="flex flex-col items-center gap-3 p-2 sm:p-5 select-none">
      <ColorLinesHud score={score} targetScore={targetScore} spawns={spawns} />

      <ColorLinesBoard
        size={size}
        grid={grid}
        selected={selected}
        blockedCell={blockedCell}
        poppingKeys={poppingKeys}
        spawnedKeys={spawnedKeys}
        spawnMap={spawnMap}
        previewPath={previewPath}
        previewColor={previewColor}
        flyingBall={flyingBall}
        scorePop={scorePop}
        gameOver={gameOver}
        score={score}
        targetScore={targetScore}
        disabled={disabled}
        onCellHover={setHoverCell}
        onCellPress={handleCellPress}
      />

      <p className="text-[11px] text-slate-400 text-center">
        Chạm bi để chọn, chạm ô trống có đường thông để di chuyển. Xếp {minLine}+ bi cùng màu thẳng hàng ngang, dọc hoặc chéo để ăn điểm!
      </p>
    </div>
  );
}

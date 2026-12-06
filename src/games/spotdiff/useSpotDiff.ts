import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { pickLevelsFromManifest } from './manifest';
import type { DataLevelEntry, DataManifest, SpotDiffGameProps, WrongPing } from './types';

/** Tải manifest ảnh và điều khiển toàn bộ vòng chơi Spot the Difference. */
export function useSpotDiff({ config, disabled, onScoreChange, onFinish }: SpotDiffGameProps) {
  const { seed, levels: requestedLevels = 3, diffsPerLevel = 5, maxMistakes = 5 } = config;

  const [manifest, setManifest] = useState<DataLevelEntry[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/spotdiff/data.json')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<DataManifest>;
      })
      .then((json) => {
        if (cancelled) return;
        setManifest(Array.isArray(json.levels) ? json.levels : []);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Không tải được dữ liệu Spot Diff');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const roundLevels = useMemo(() => {
    if (!manifest || manifest.length === 0) return [];
    return pickLevelsFromManifest(manifest, seed, requestedLevels, diffsPerLevel);
  }, [manifest, seed, requestedLevels, diffsPerLevel]);

  const totalLevels = roundLevels.length || requestedLevels;

  const [levelIdx, setLevelIdx] = useState(0);
  const [foundIndices, setFoundIndices] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [wrongPing, setWrongPing] = useState<WrongPing | null>(null);
  const [gameOver, setGameOver] = useState<'won' | 'lost' | null>(null);

  const finishedRef = useRef(false);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    setLevelIdx(0);
    setFoundIndices([]);
    setMistakes(0);
    setWrongPing(null);
    setGameOver(null);
    finishedRef.current = false;
  }, [roundLevels]);

  const current = roundLevels[levelIdx] ?? null;
  const targetInLevel = current ? current.differences.length : 0;
  const levelCleared = current !== null && targetInLevel > 0 && foundIndices.length >= targetInLevel;

  // Điểm số: mỗi màn xong = 100 điểm, màn đang chơi cộng số điểm đã tìm
  const currentScore =
    gameOver === 'won'
      ? totalLevels * 100
      : levelCleared
        ? (levelIdx + 1) * 100
        : levelIdx * 100 + foundIndices.length;

  useEffect(() => {
    if (!current || roundLevels.length === 0) return;
    const inLevelFrac = targetInLevel > 0 ? foundIndices.length / targetInLevel : 0;
    const prog = Math.min(1, (levelIdx + inLevelFrac) / Math.max(1, totalLevels));
    onScoreRef.current(currentScore, gameOver === 'won' ? 1 : prog);
  }, [current, roundLevels.length, foundIndices.length, targetInLevel, levelIdx, totalLevels, currentScore, gameOver]);

  useEffect(() => {
    if (!levelCleared || gameOver || !current) return;
    if (levelIdx + 1 >= totalLevels) {
      if (!disabled && !finishedRef.current) {
        finishedRef.current = true;
        setGameOver('won');
        onFinishRef.current({ score: totalLevels * 100 });
      }
      return;
    }
    const id = window.setTimeout(() => {
      setLevelIdx((i) => i + 1);
      setFoundIndices([]);
      setWrongPing(null);
    }, 650);
    return () => window.clearTimeout(id);
  }, [levelCleared, levelIdx, totalLevels, gameOver, disabled, current]);

  const handleSvgTap = useCallback(
    (e: PointerEvent<SVGSVGElement>) => {
      if (!current || disabled || gameOver || levelCleared || finishedRef.current) return;
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      const w = current.width || 1200;
      const h = current.height || 896;
      const x = ((e.clientX - rect.left) / rect.width) * w;
      const y = ((e.clientY - rect.top) / rect.height) * h;

      // Cho phép biên độ chạm rộng hơn một chút để dễ bấm trên màn hình điện thoại
      const hitIdx = current.differences.findIndex((d, i) => {
        if (foundIndices.includes(i)) return false;
        return Math.hypot(x - d.x, y - d.y) <= d.radius + 22;
      });

      if (hitIdx >= 0) {
        setFoundIndices((prev) => [...prev, hitIdx]);
        return;
      }

      const pingKey = `${Date.now()}`;
      setWrongPing({
        xPct: (x / w) * 100,
        yPct: (y / h) * 100,
        id: pingKey,
      });
      window.setTimeout(() => setWrongPing((cur) => (cur?.id === pingKey ? null : cur)), 550);

      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      if (nextMistakes >= maxMistakes && !finishedRef.current) {
        finishedRef.current = true;
        setGameOver('lost');
        const scoreAtLoss = levelIdx * 100 + foundIndices.length;
        onFinishRef.current({ score: scoreAtLoss });
      }
    },
    [current, disabled, gameOver, levelCleared, foundIndices, mistakes, maxMistakes, levelIdx],
  );

  return {
    loadError,
    current,
    levelIdx,
    totalLevels,
    foundIndices,
    mistakes,
    maxMistakes,
    wrongPing,
    gameOver,
    targetInLevel,
    levelCleared,
    handleSvgTap,
  };
}

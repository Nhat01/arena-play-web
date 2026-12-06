import { useCallback, useEffect, useMemo, useState } from 'react';
import { parseLevel, selectSokobanLevels } from './levels';
import type { LevelState, SokobanGameProps } from './types';

/** Trạng thái, luật di chuyển và điều khiển bàn phím của Sokoban. */
export function useSokoban({ config, disabled, onScoreChange, onFinish }: SokobanGameProps) {
  const { seed, levels: totalLevels, difficulty = 'medium' } = config;

  const selectedLevels = useMemo(
    () => selectSokobanLevels(seed, totalLevels, difficulty),
    [seed, totalLevels, difficulty],
  );

  const [levelIdx, setLevelIdx] = useState(0);
  const [state, setState] = useState<LevelState>(() => parseLevel(selectedLevels[0]));

  useEffect(() => {
    setLevelIdx(0);
    setState(parseLevel(selectedLevels[0]));
  }, [selectedLevels]);

  const { boxesOnGoals, totalGoals, levelDone } = useMemo(() => {
    let onGoal = 0;
    for (const b of state.boxes) {
      if (state.goals.has(b)) onGoal++;
    }
    const tot = state.goals.size;
    return { boxesOnGoals: onGoal, totalGoals: tot, levelDone: tot > 0 && onGoal === tot };
  }, [state]);

  const clearedCount = levelIdx + (levelDone ? 1 : 0);
  const wonAll = clearedCount >= totalLevels && levelDone;

  useEffect(() => {
    const prog = Math.min(
      1,
      (levelIdx + (totalGoals > 0 ? boxesOnGoals / totalGoals : 0)) / Math.max(1, totalLevels),
    );
    onScoreChange(Math.min(totalLevels, clearedCount), prog);
    if (wonAll && !disabled) {
      onFinish({ score: totalLevels });
    }
  }, [clearedCount, levelIdx, boxesOnGoals, totalGoals, totalLevels, wonAll, disabled, onScoreChange, onFinish]);

  useEffect(() => {
    if (!levelDone || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      const nextIdx = levelIdx + 1;
      setLevelIdx(nextIdx);
      setState(parseLevel(selectedLevels[nextIdx]));
    }, 380);
    return () => clearTimeout(id);
  }, [levelDone, levelIdx, totalLevels, selectedLevels]);

  const move = useCallback(
    (dr: number, dc: number) => {
      if (disabled || levelDone) return;
      setState((cur) => {
        const nr = cur.player.r + dr;
        const nc = cur.player.c + dc;
        if (nr < 0 || nr >= cur.rows || nc < 0 || nc >= cur.cols || cur.walls[nr][nc]) return cur;

        const nextKey = `${nr},${nc}`;
        const nextBoxes = new Set(cur.boxes);
        if (nextBoxes.has(nextKey)) {
          const br = nr + dr;
          const bc = nc + dc;
          const boxDestKey = `${br},${bc}`;
          if (br < 0 || br >= cur.rows || bc < 0 || bc >= cur.cols || cur.walls[br][bc] || nextBoxes.has(boxDestKey)) {
            return cur;
          }
          nextBoxes.delete(nextKey);
          nextBoxes.add(boxDestKey);
        }

        return { ...cur, player: { r: nr, c: nc }, boxes: nextBoxes };
      });
    },
    [disabled, levelDone],
  );

  const resetLevel = useCallback(() => {
    if (disabled || levelDone) return;
    setState(parseLevel(selectedLevels[levelIdx]));
  }, [disabled, levelDone, selectedLevels, levelIdx]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.code === 'ArrowUp' || e.code === 'KeyW') move(-1, 0);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') move(1, 0);
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') move(0, -1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') move(0, 1);
      else if (e.code === 'KeyR') resetLevel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [move, resetLevel]);

  return {
    levelIdx,
    totalLevels,
    state,
    boxesOnGoals,
    totalGoals,
    levelDone,
    wonAll,
    move,
    resetLevel,
  };
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parseLevel, selectSokobanLevels } from './levels';
import type { LevelState, SokobanGameProps } from './types';

export type SokobanFacing = 'up' | 'down' | 'left' | 'right';

export interface SokobanBoxEntity {
  id: number;
  r: number;
  c: number;
}

function initBoxEntities(boxes: Set<string>): SokobanBoxEntity[] {
  return [...boxes].map((key, idx) => {
    const [r, c] = key.split(',').map(Number);
    return { id: idx, r, c };
  });
}

function facingFromDelta(dr: number, dc: number): SokobanFacing {
  if (dr < 0) return 'up';
  if (dr > 0) return 'down';
  if (dc < 0) return 'left';
  return 'right';
}

/** Trạng thái, luật di chuyển, tracking ID thùng trượt mượt và điều khiển của Sokoban. */
export function useSokoban({ config, disabled, onScoreChange, onFinish }: SokobanGameProps) {
  const { seed, levels: totalLevels, difficulty = 'medium' } = config;

  const selectedLevels = useMemo(
    () => selectSokobanLevels(seed, totalLevels, difficulty),
    [seed, totalLevels, difficulty],
  );

  const [levelIdx, setLevelIdx] = useState(0);
  const [state, setState] = useState<LevelState>(() => parseLevel(selectedLevels[0]));
  const [boxEntities, setBoxEntities] = useState<SokobanBoxEntity[]>(() =>
    initBoxEntities(parseLevel(selectedLevels[0]).boxes),
  );
  const [facing, setFacing] = useState<SokobanFacing>('down');
  const [steps, setSteps] = useState(0);
  const [pushSeq, setPushSeq] = useState(0);
  const [bumpSeq, setBumpSeq] = useState(0);

  const boxEntitiesRef = useRef<SokobanBoxEntity[]>(boxEntities);
  boxEntitiesRef.current = boxEntities;

  useEffect(() => {
    const parsed = parseLevel(selectedLevels[0]);
    const entities = initBoxEntities(parsed.boxes);
    boxEntitiesRef.current = entities;
    setLevelIdx(0);
    setState(parsed);
    setBoxEntities(entities);
    setFacing('down');
    setSteps(0);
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
      const parsed = parseLevel(selectedLevels[nextIdx]);
      const entities = initBoxEntities(parsed.boxes);
      boxEntitiesRef.current = entities;
      setLevelIdx(nextIdx);
      setState(parsed);
      setBoxEntities(entities);
      setFacing('down');
      setSteps(0);
    }, 480);
    return () => clearTimeout(id);
  }, [levelDone, levelIdx, totalLevels, selectedLevels]);

  const move = useCallback(
    (dr: number, dc: number) => {
      if (disabled || levelDone) return;
      setFacing(facingFromDelta(dr, dc));

      setState((cur) => {
        const nr = cur.player.r + dr;
        const nc = cur.player.c + dc;
        if (nr < 0 || nr >= cur.rows || nc < 0 || nc >= cur.cols || cur.walls[nr][nc]) {
          setBumpSeq((s) => s + 1);
          return cur;
        }

        const nextKey = `${nr},${nc}`;
        const nextBoxes = new Set(cur.boxes);
        let pushed = false;
        if (nextBoxes.has(nextKey)) {
          const br = nr + dr;
          const bc = nc + dc;
          const boxDestKey = `${br},${bc}`;
          if (
            br < 0 ||
            br >= cur.rows ||
            bc < 0 ||
            bc >= cur.cols ||
            cur.walls[br][bc] ||
            nextBoxes.has(boxDestKey)
          ) {
            setBumpSeq((s) => s + 1);
            return cur;
          }
          nextBoxes.delete(nextKey);
          nextBoxes.add(boxDestKey);
          pushed = true;

          const updatedEntities = boxEntitiesRef.current.map((b) =>
            b.r === nr && b.c === nc ? { ...b, r: br, c: bc } : b,
          );
          boxEntitiesRef.current = updatedEntities;
          setBoxEntities(updatedEntities);
          setPushSeq((s) => s + 1);
        }

        setSteps((s) => s + 1);
        if (!pushed) {
          // Giữ nguyên entity boxes khi chỉ di chuyển nhân vật
        }
        return { ...cur, player: { r: nr, c: nc }, boxes: nextBoxes };
      });
    },
    [disabled, levelDone],
  );

  const resetLevel = useCallback(() => {
    if (disabled || levelDone) return;
    const parsed = parseLevel(selectedLevels[levelIdx]);
    const entities = initBoxEntities(parsed.boxes);
    boxEntitiesRef.current = entities;
    setState(parsed);
    setBoxEntities(entities);
    setFacing('down');
    setSteps(0);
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
    boxEntities,
    facing,
    steps,
    pushSeq,
    bumpSeq,
    boxesOnGoals,
    totalGoals,
    levelDone,
    wonAll,
    move,
    resetLevel,
  };
}

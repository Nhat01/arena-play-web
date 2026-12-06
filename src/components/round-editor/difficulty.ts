import { DIFFICULTY_LEVELS } from './constants';
import { FLOWFREE_PRESETS, GENERIC_PRESETS, PRESET_TABLES } from './presets';
import type { DifficultyKey, DraftRound } from './types';

/** Áp dụng preset độ khó mặc định cho một trò chơi. */
export function presetFor(
  gameId: string,
  level: DifficultyKey,
  currentOpts: Record<string, unknown>,
): { durationSec: number; options: Record<string, unknown>; paramsJson?: string } {
  if (gameId === 'flowfree') {    const isCube = currentOpts.variant === 'cube';
    const m = FLOWFREE_PRESETS[level];
    return {
      durationSec: m.durationSec,
      options: {
        ...currentOpts,
        levels: m.levels,
        gridSize: isCube ? m.cubeSize : m.gridSize,
        difficulty: m.difficulty,
      },
    };
  }

  if (gameId === 'generic') {
    const m = GENERIC_PRESETS[level];
    return {
      durationSec: m.durationSec,
      options: {
        ...currentOpts,
        client: currentOpts.client || 'memory-match',
        title: currentOpts.title || 'Lật hình trí nhớ',
        maxScorePerSec: 5,
        maxScore: 500,
        completeScore: m.pairs,
      },
      paramsJson: JSON.stringify({ pairs: m.pairs }, null, 2),
    };
  }

  const preset = PRESET_TABLES[gameId]?.[level];
  if (!preset) return { durationSec: 180, options: currentOpts };
  // Jigsaw giữ lại ảnh đang chọn khi đổi độ khó
  const options =
    gameId === 'jigsaw' ? { ...currentOpts, ...preset.options } : { ...preset.options };
  return { durationSec: preset.durationSec, options };
}

/** Dò xem cấu hình hiện tại có khớp đúng một preset độ khó nào không. */
export function detectDifficulty(d: DraftRound): DifficultyKey | null {
  for (const lv of DIFFICULTY_LEVELS) {
    const p = presetFor(d.game, lv.key, d.options);
    if (Number(d.durationSec) !== p.durationSec) continue;
    const keys = Object.keys(p.options).filter((k) => k !== 'image');
    const allMatch = keys.every((k) => {
      const a = d.options[k];
      const b = p.options[k];
      if (typeof b === 'number') return Number(a) === b;
      return String(a ?? '') === String(b ?? '');
    });
    if (!allMatch) continue;
    if (p.paramsJson !== undefined && d.paramsJson.trim() !== p.paramsJson.trim()) continue;
    return lv.key;
  }
  return null;
}

import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Gauge,
  Image as ImageIcon,
  Plus,
  Save,
  Shuffle,
  Trash2,
} from 'lucide-react';
import type { AdminRoundConfig, GameCatalogItem, PassMode, PointsMode } from '../types/game';
import { JIGSAW_PRESETS } from '../games/jigsawPresets';
import { GRAVITY_LABELS, type GravityMode } from '../games/PikachuGame';
import { GamePickerModal, getGameMeta } from './GameCatalogPicker';

interface Props {
  games: GameCatalogItem[];
  rounds: AdminRoundConfig[];
  roundIndex: number;
  disabled: boolean;
  onSave: (upcomingRounds: AdminRoundConfig[]) => Promise<void>;
}

type DifficultyKey = 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';

const DIFFICULTY_LEVELS: Array<{
  key: DifficultyKey;
  label: string;
  idleCls: string;
  activeCls: string;
}> = [
  {
    key: 'easy',
    label: 'Dễ',
    idleCls: 'hover:bg-emerald-500/20 hover:text-emerald-300 hover:border-emerald-500/40',
    activeCls: 'bg-emerald-600 text-white border-emerald-400 ring-1 ring-emerald-400/50',
  },
  {
    key: 'normal',
    label: 'Bình thường',
    idleCls: 'hover:bg-cyan-500/20 hover:text-cyan-300 hover:border-cyan-500/40',
    activeCls: 'bg-cyan-600 text-white border-cyan-400 ring-1 ring-cyan-400/50',
  },
  {
    key: 'medium',
    label: 'Trung bình',
    idleCls: 'hover:bg-indigo-500/20 hover:text-indigo-300 hover:border-indigo-500/40',
    activeCls: 'bg-indigo-600 text-white border-indigo-400 ring-1 ring-indigo-400/50',
  },
  {
    key: 'hard',
    label: 'Khó',
    idleCls: 'hover:bg-amber-500/20 hover:text-amber-300 hover:border-amber-500/40',
    activeCls: 'bg-amber-600 text-white border-amber-400 ring-1 ring-amber-400/50',
  },
  {
    key: 'extreme',
    label: 'Cực khó',
    idleCls: 'hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/40',
    activeCls: 'bg-rose-600 text-white border-rose-400 ring-1 ring-rose-400/50',
  },
];

function presetFor(
  gameId: string,
  level: DifficultyKey,
  currentOpts: Record<string, unknown>,
): { durationSec: number; options: Record<string, unknown>; paramsJson?: string } {
  switch (gameId) {
    case 'jigsaw': {
      const map: Record<DifficultyKey, { rows: number; cols: number; durationSec: number }> = {
        easy: { rows: 3, cols: 3, durationSec: 120 },
        normal: { rows: 4, cols: 4, durationSec: 180 },
        medium: { rows: 5, cols: 5, durationSec: 240 },
        hard: { rows: 6, cols: 6, durationSec: 300 },
        extreme: { rows: 8, cols: 8, durationSec: 420 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { ...currentOpts, rows: m.rows, cols: m.cols },
      };
    }
    case 'pikachu': {
      const map: Record<DifficultyKey, { rows: number; cols: number; kinds: number; gravity: GravityMode; durationSec: number }> = {
        easy: { rows: 6, cols: 10, kinds: 12, gravity: 'none', durationSec: 150 },
        normal: { rows: 8, cols: 12, kinds: 18, gravity: 'down', durationSec: 180 },
        medium: { rows: 8, cols: 14, kinds: 22, gravity: 'left', durationSec: 210 },
        hard: { rows: 10, cols: 16, kinds: 28, gravity: 'center-v', durationSec: 240 },
        extreme: { rows: 10, cols: 18, kinds: 34, gravity: 'diag-dl', durationSec: 300 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { rows: m.rows, cols: m.cols, kinds: m.kinds, gravity: m.gravity },
      };
    }
    case 'tetris': {
      const map: Record<DifficultyKey, { targetLines: number; durationSec: number }> = {
        easy: { targetLines: 10, durationSec: 150 },
        normal: { targetLines: 20, durationSec: 180 },
        medium: { targetLines: 30, durationSec: 210 },
        hard: { targetLines: 40, durationSec: 240 },
        extreme: { targetLines: 60, durationSec: 300 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { targetLines: m.targetLines },
      };
    }
    case 'watersort': {
      const map: Record<DifficultyKey, { colors: number; emptyTubes: number; tubeCapacity: number; durationSec: number }> = {
        easy: { colors: 4, emptyTubes: 2, tubeCapacity: 4, durationSec: 120 },
        normal: { colors: 6, emptyTubes: 2, tubeCapacity: 4, durationSec: 150 },
        medium: { colors: 8, emptyTubes: 2, tubeCapacity: 4, durationSec: 180 },
        hard: { colors: 10, emptyTubes: 2, tubeCapacity: 4, durationSec: 240 },
        extreme: { colors: 12, emptyTubes: 1, tubeCapacity: 4, durationSec: 300 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { colors: m.colors, emptyTubes: m.emptyTubes, tubeCapacity: m.tubeCapacity },
      };
    }
    case 'minesweeper': {
      const map: Record<DifficultyKey, { rows: number; cols: number; mines: number; durationSec: number }> = {
        easy: { rows: 8, cols: 8, mines: 8, durationSec: 120 },
        normal: { rows: 9, cols: 9, mines: 10, durationSec: 180 },
        medium: { rows: 10, cols: 10, mines: 15, durationSec: 210 },
        hard: { rows: 12, cols: 12, mines: 24, durationSec: 270 },
        extreme: { rows: 14, cols: 14, mines: 38, durationSec: 330 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { rows: m.rows, cols: m.cols, mines: m.mines },
      };
    }
    case 'sudoku': {
      const map: Record<DifficultyKey, { clues: number; maxMistakes: number; durationSec: number }> = {
        easy: { clues: 46, maxMistakes: 5, durationSec: 180 },
        normal: { clues: 38, maxMistakes: 3, durationSec: 240 },
        medium: { clues: 32, maxMistakes: 3, durationSec: 300 },
        hard: { clues: 27, maxMistakes: 2, durationSec: 360 },
        extreme: { clues: 22, maxMistakes: 1, durationSec: 420 },
      };
      const m = map[level];
      return { durationSec: m.durationSec, options: { clues: m.clues, maxMistakes: m.maxMistakes } };
    }
    case 'sokoban': {
      const map: Record<DifficultyKey, { levels: number; difficulty: DifficultyKey; durationSec: number }> = {
        easy: { levels: 2, difficulty: 'easy', durationSec: 120 },
        normal: { levels: 3, difficulty: 'normal', durationSec: 150 },
        medium: { levels: 3, difficulty: 'medium', durationSec: 180 },
        hard: { levels: 4, difficulty: 'hard', durationSec: 240 },
        extreme: { levels: 5, difficulty: 'extreme', durationSec: 300 },
      };
      const m = map[level];
      return { durationSec: m.durationSec, options: { levels: m.levels, difficulty: m.difficulty } };
    }
    case 'unblockme': {
      const map: Record<DifficultyKey, { levels: number; difficulty: DifficultyKey; durationSec: number }> = {
        easy: { levels: 3, difficulty: 'easy', durationSec: 120 },
        normal: { levels: 4, difficulty: 'normal', durationSec: 150 },
        medium: { levels: 4, difficulty: 'medium', durationSec: 180 },
        hard: { levels: 5, difficulty: 'hard', durationSec: 240 },
        extreme: { levels: 6, difficulty: 'extreme', durationSec: 300 },
      };
      const m = map[level];
      return { durationSec: m.durationSec, options: { levels: m.levels, difficulty: m.difficulty } };
    }
    case 'columns': {
      const map: Record<DifficultyKey, { targetScore: number; kinds: number; speedLevel: number; durationSec: number }> = {
        easy: { targetScore: 1500, kinds: 5, speedLevel: 1, durationSec: 120 },
        normal: { targetScore: 2500, kinds: 5, speedLevel: 2, durationSec: 150 },
        medium: { targetScore: 3500, kinds: 6, speedLevel: 2, durationSec: 150 },
        hard: { targetScore: 5000, kinds: 6, speedLevel: 3, durationSec: 180 },
        extreme: { targetScore: 7000, kinds: 7, speedLevel: 4, durationSec: 180 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { targetScore: m.targetScore, kinds: m.kinds, speedLevel: m.speedLevel },
      };
    }
    case 'connectdots': {
      const map: Record<DifficultyKey, { levels: number; gridSize: number; difficulty: DifficultyKey; durationSec: number }> = {
        easy: { levels: 2, gridSize: 5, difficulty: 'easy', durationSec: 120 },
        normal: { levels: 3, gridSize: 6, difficulty: 'normal', durationSec: 150 },
        medium: { levels: 3, gridSize: 6, difficulty: 'medium', durationSec: 180 },
        hard: { levels: 4, gridSize: 7, difficulty: 'hard', durationSec: 210 },
        extreme: { levels: 5, gridSize: 8, difficulty: 'extreme', durationSec: 270 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { levels: m.levels, gridSize: m.gridSize, difficulty: m.difficulty },
      };
    }
    case 'flowfree': {
      const map: Record<DifficultyKey, { levels: number; gridSize: number; difficulty: DifficultyKey; durationSec: number }> = {
        easy: { levels: 2, gridSize: 5, difficulty: 'easy', durationSec: 120 },
        normal: { levels: 3, gridSize: 6, difficulty: 'normal', durationSec: 150 },
        medium: { levels: 3, gridSize: 6, difficulty: 'medium', durationSec: 180 },
        hard: { levels: 4, gridSize: 7, difficulty: 'hard', durationSec: 210 },
        extreme: { levels: 5, gridSize: 8, difficulty: 'extreme', durationSec: 270 },
      };
      const m = map[level];
      const cap = currentOpts.variant === 'hex' ? 7 : 8;
      return {
        durationSec: m.durationSec,
        options: {
          ...currentOpts,
          levels: m.levels,
          gridSize: Math.min(m.gridSize, cap),
          difficulty: m.difficulty,
        },
      };
    }
    case 'memorymatch': {
      const map: Record<DifficultyKey, { pairs: number; durationSec: number }> = {
        easy: { pairs: 6, durationSec: 90 },
        normal: { pairs: 10, durationSec: 120 },
        medium: { pairs: 14, durationSec: 150 },
        hard: { pairs: 20, durationSec: 180 },
        extreme: { pairs: 28, durationSec: 240 },
      };
      const m = map[level];
      return { durationSec: m.durationSec, options: { pairs: m.pairs } };
    }
    case 'colorlines': {
      const map: Record<DifficultyKey, { targetScore: number; colors: number; minLine: number; durationSec: number }> = {
        easy: { targetScore: 80, colors: 5, minLine: 4, durationSec: 150 },
        normal: { targetScore: 120, colors: 6, minLine: 5, durationSec: 180 },
        medium: { targetScore: 160, colors: 7, minLine: 5, durationSec: 240 },
        hard: { targetScore: 240, colors: 7, minLine: 5, durationSec: 300 },
        extreme: { targetScore: 350, colors: 7, minLine: 5, durationSec: 360 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { targetScore: m.targetScore, colors: m.colors, minLine: m.minLine },
      };
    }
    case 'tripletile': {
      const map: Record<DifficultyKey, { totalTriplets: number; kinds: number; durationSec: number }> = {
        easy: { totalTriplets: 10, kinds: 6, durationSec: 120 },
        normal: { totalTriplets: 14, kinds: 8, durationSec: 150 },
        medium: { totalTriplets: 18, kinds: 10, durationSec: 180 },
        hard: { totalTriplets: 24, kinds: 13, durationSec: 240 },
        extreme: { totalTriplets: 30, kinds: 16, durationSec: 300 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { totalTriplets: m.totalTriplets, kinds: m.kinds },
      };
    }
    case 'nutsbolts': {
      const map: Record<DifficultyKey, { levels: number; difficulty: DifficultyKey; durationSec: number }> = {
        easy: { levels: 2, difficulty: 'easy', durationSec: 120 },
        normal: { levels: 3, difficulty: 'normal', durationSec: 150 },
        medium: { levels: 3, difficulty: 'medium', durationSec: 180 },
        hard: { levels: 4, difficulty: 'hard', durationSec: 210 },
        extreme: { levels: 5, difficulty: 'extreme', durationSec: 270 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { levels: m.levels, difficulty: m.difficulty },
      };
    }
    case 'spotdiff': {
      const map: Record<DifficultyKey, { levels: number; diffsPerLevel: number; maxMistakes: number; durationSec: number }> = {
        easy: { levels: 2, diffsPerLevel: 4, maxMistakes: 8, durationSec: 120 },
        normal: { levels: 3, diffsPerLevel: 4, maxMistakes: 6, durationSec: 150 },
        medium: { levels: 3, diffsPerLevel: 5, maxMistakes: 5, durationSec: 180 },
        hard: { levels: 4, diffsPerLevel: 6, maxMistakes: 4, durationSec: 210 },
        extreme: { levels: 4, diffsPerLevel: 7, maxMistakes: 3, durationSec: 240 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { levels: m.levels, diffsPerLevel: m.diffsPerLevel, maxMistakes: m.maxMistakes },
      };
    }
    case 'bubbleshooter': {
      const map: Record<DifficultyKey, { targetScore: number; colors: number; initialRows: number; durationSec: number }> = {
        easy: { targetScore: 800, colors: 4, initialRows: 4, durationSec: 150 },
        normal: { targetScore: 1200, colors: 5, initialRows: 4, durationSec: 180 },
        medium: { targetScore: 1500, colors: 5, initialRows: 5, durationSec: 180 },
        hard: { targetScore: 2200, colors: 6, initialRows: 6, durationSec: 240 },
        extreme: { targetScore: 3200, colors: 7, initialRows: 6, durationSec: 300 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { targetScore: m.targetScore, colors: m.colors, initialRows: m.initialRows },
      };
    }
    case 'pipeconnect': {
      const map: Record<DifficultyKey, { levels: number; gridSize: number; difficulty: DifficultyKey; durationSec: number }> = {
        easy: { levels: 2, gridSize: 4, difficulty: 'easy', durationSec: 120 },
        normal: { levels: 3, gridSize: 5, difficulty: 'normal', durationSec: 150 },
        medium: { levels: 3, gridSize: 5, difficulty: 'medium', durationSec: 180 },
        hard: { levels: 4, gridSize: 6, difficulty: 'hard', durationSec: 210 },
        extreme: { levels: 5, gridSize: 7, difficulty: 'extreme', durationSec: 270 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { levels: m.levels, gridSize: m.gridSize, difficulty: m.difficulty },
      };
    }
    case 'mathblitz': {
      const map: Record<DifficultyKey, { targetCount: number; maxNumber: number; ops: string; durationSec: number }> = {
        easy: { targetCount: 15, maxNumber: 20, ops: 'addsub', durationSec: 60 },
        normal: { targetCount: 20, maxNumber: 40, ops: 'basic', durationSec: 80 },
        medium: { targetCount: 25, maxNumber: 60, ops: 'basic', durationSec: 90 },
        hard: { targetCount: 35, maxNumber: 99, ops: 'all', durationSec: 120 },
        extreme: { targetCount: 50, maxNumber: 200, ops: 'all', durationSec: 150 },
      };
      const m = map[level];
      return {
        durationSec: m.durationSec,
        options: { targetCount: m.targetCount, maxNumber: m.maxNumber, ops: m.ops },
      };
    }
    case 'tapfast': {
      const map: Record<DifficultyKey, number> = {
        easy: 10,
        normal: 15,
        medium: 20,
        hard: 30,
        extreme: 45,
      };
      return { durationSec: map[level], options: {} };
    }
    case 'generic': {
      const map: Record<DifficultyKey, { pairs: number; durationSec: number }> = {
        easy: { pairs: 6, durationSec: 90 },
        normal: { pairs: 10, durationSec: 120 },
        medium: { pairs: 14, durationSec: 150 },
        hard: { pairs: 20, durationSec: 210 },
        extreme: { pairs: 28, durationSec: 270 },
      };
      const m = map[level];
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
    default:
      return { durationSec: 180, options: currentOpts };
  }
}

interface DraftRound {
  game: string;
  durationSec: number;
  quotaType: 'none' | 'keep' | 'keepPercent';
  quotaValue: number;
  passMode: PassMode;
  endWhenFull: boolean;
  pointsMode: PointsMode;
  options: Record<string, unknown>;
  paramsJson: string;
}

/** Tu dong nhan dien muc do kho dang khop; neu Admin tu chinh thong so thi tra ve null (bo selected). */
function detectDifficulty(d: DraftRound): DifficultyKey | null {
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

function toDraft(r: AdminRoundConfig): DraftRound {
  const quotaType = r.keep != null ? 'keep' : r.keepPercent != null ? 'keepPercent' : 'none';
  const quotaValue = r.keep ?? r.keepPercent ?? 50;
  return {
    game: r.game,
    durationSec: r.durationSec,
    quotaType,
    quotaValue,
    passMode: r.passMode,
    endWhenFull: r.endWhenFull ?? true,
    pointsMode: r.pointsMode ?? 'rank',
    options: { ...(r.options ?? {}) },
    paramsJson: JSON.stringify(r.options?.params ?? { pairs: 12 }, null, 2),
  };
}

function defaultOptionsFor(gameId: string): Record<string, unknown> {
  switch (gameId) {
    case 'jigsaw':
      return { rows: 5, cols: 5, image: '' };
    case 'pikachu':
      return { rows: 8, cols: 14, kinds: 20, gravity: 'none' };
    case 'tetris':
      return { targetLines: 30 };
    case 'watersort':
      return { colors: 7, emptyTubes: 2, tubeCapacity: 4 };
    case 'minesweeper':
      return { rows: 9, cols: 9, mines: 10 };
    case 'sudoku':
      return { clues: 36, maxMistakes: 3 };
    case 'sokoban':
      return { levels: 3, difficulty: 'medium' };
    case 'unblockme':
      return { levels: 4, difficulty: 'medium' };
    case 'columns':
      return { targetScore: 3000, kinds: 6, speedLevel: 2 };
    case 'connectdots':
      return { levels: 3, gridSize: 6, difficulty: 'medium' };
    case 'flowfree':
      return { levels: 3, gridSize: 6, difficulty: 'medium', variant: 'square' };
    case 'memorymatch':
      return { pairs: 14 };
    case 'colorlines':
      return { targetScore: 150, colors: 7, minLine: 5 };
    case 'tripletile':
      return { totalTriplets: 18, kinds: 10 };
    case 'nutsbolts':
      return { levels: 3, difficulty: 'medium' };
    case 'spotdiff':
      return { levels: 3, diffsPerLevel: 5, maxMistakes: 5 };
    case 'bubbleshooter':
      return { targetScore: 1500, colors: 5, initialRows: 5 };
    case 'pipeconnect':
      return { levels: 3, gridSize: 5, difficulty: 'medium' };
    case 'mathblitz':
      return { targetCount: 25, maxNumber: 50, ops: 'basic' };
    case 'generic':
      return {
        client: 'memory-match',
        title: 'Lật hình trí nhớ',
        maxScorePerSec: 5,
        maxScore: 200,
        completeScore: 12,
      };
    default:
      return {};
  }
}

export function RoundEditor({ games, rounds, roundIndex, disabled, onSave }: Props) {
  const [drafts, setDrafts] = useState<DraftRound[]>([]);
  const [saving, setSaving] = useState(false);
  const [pickerIdx, setPickerIdx] = useState<number | null>(null);

  useEffect(() => {
    const upcoming = rounds.slice(roundIndex + 1);
    setDrafts(upcoming.map(toDraft));
  }, [rounds, roundIndex]);

  function updateDraft(idx: number, patch: Partial<DraftRound>) {
    setDrafts((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  }

  function updateOption(idx: number, key: string, value: unknown) {
    setDrafts((prev) =>
      prev.map((d, i) => (i === idx ? { ...d, options: { ...d.options, [key]: value } } : d)),
    );
  }

  function applyDifficulty(idx: number, level: DifficultyKey) {
    const d = drafts[idx];
    const p = presetFor(d.game, level, d.options);
    updateDraft(idx, {
      durationSec: p.durationSec,
      options: p.options,
      ...(p.paramsJson ? { paramsJson: p.paramsJson } : {}),
    });
  }

  function changeGame(idx: number, gameId: string) {
    if (idx < 0 || idx >= drafts.length) return;
    const cat = games.find((g) => g.id === gameId);
    const dur = typeof cat?.defaults?.durationSec === 'number' ? cat.defaults.durationSec : 180;
    const canComplete =
      gameId === 'jigsaw' ||
      gameId === 'pikachu' ||
      gameId === 'watersort' ||
      gameId === 'tetris' ||
      gameId === 'minesweeper' ||
      gameId === 'sudoku' ||
      gameId === 'mathblitz' ||
      gameId === 'sokoban' ||
      gameId === 'unblockme' ||
      gameId === 'columns' ||
      gameId === 'connectdots' ||
      gameId === 'flowfree' ||
      gameId === 'memorymatch' ||
      gameId === 'colorlines' ||
      gameId === 'tripletile' ||
      gameId === 'nutsbolts' ||
      gameId === 'spotdiff' ||
      gameId === 'bubbleshooter' ||
      gameId === 'pipeconnect' ||
      gameId === 'generic';
    updateDraft(idx, {
      game: gameId,
      durationSec: dur,
      passMode: canComplete ? drafts[idx].passMode : 'rank',
      options: defaultOptionsFor(gameId),
      paramsJson: JSON.stringify({ pairs: 12 }, null, 2),
    });
  }

  function addRound() {
    const g = games[0]?.id || 'jigsaw';
    const dur = (games[0]?.defaults?.durationSec as number) || 180;
    setDrafts((prev) => [
      ...prev,
      {
        game: g,
        durationSec: dur,
        quotaType: 'none',
        quotaValue: 50,
        passMode: 'rank',
        endWhenFull: true,
        pointsMode: 'rank',
        options: defaultOptionsFor(g),
        paramsJson: JSON.stringify({ pairs: 12 }, null, 2),
      },
    ]);
  }

  function moveRound(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= drafts.length) return;
    setDrafts((prev) => {
      const next = prev.slice();
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  async function handleSave() {
    if (!drafts.length) return;
    setSaving(true);
    const payload: AdminRoundConfig[] = drafts.map((d) => {
      const opts = { ...d.options };
      if (d.game === 'generic') {
        try {
          opts.params = JSON.parse(d.paramsJson || '{}');
        } catch {
          opts.params = {};
        }
      }
      if (d.game === 'jigsaw' && !opts.image) {
        opts.image = null;
      }
      if (d.game === 'tetris' && (!opts.targetLines || Number(opts.targetLines) <= 0)) {
        opts.targetLines = null;
      }
      if (d.game === 'columns' && (!opts.targetScore || Number(opts.targetScore) <= 0)) {
        opts.targetScore = null;
      }
      if (d.game === 'colorlines' && (!opts.targetScore || Number(opts.targetScore) <= 0)) {
        opts.targetScore = null;
      }
      if (d.game === 'bubbleshooter' && (!opts.targetScore || Number(opts.targetScore) <= 0)) {
        opts.targetScore = null;
      }
      return {
        game: d.game,
        durationSec: Number(d.durationSec) || 120,
        keep: d.quotaType === 'keep' ? Number(d.quotaValue) || 1 : null,
        keepPercent: d.quotaType === 'keepPercent' ? Number(d.quotaValue) || 50 : null,
        passMode: d.passMode,
        endWhenFull: d.endWhenFull,
        pointsMode: d.pointsMode,
        options: opts,
      };
    });
    await onSave(payload);
    setSaving(false);
  }

  const playedRounds = rounds.slice(0, roundIndex + 1);

  return (
    <div className="space-y-4">
      {playedRounds.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Các vòng đã/đang diễn ra</div>
          <div className="flex flex-wrap gap-2">
            {playedRounds.map((r, i) => (
              <span
                key={i}
                className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400 font-mono"
              >
                Vòng {i + 1}: {r.label || r.game} ({r.durationSec}s)
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {drafts.map((d, idx) => {
          const roundNumber = roundIndex + 2 + idx;
          const activeDifficulty = detectDifficulty(d);
          const supportsCompletion =
            d.game === 'jigsaw' ||
            d.game === 'pikachu' ||
            d.game === 'watersort' ||
            d.game === 'minesweeper' ||
            d.game === 'sudoku' ||
            d.game === 'mathblitz' ||
            d.game === 'sokoban' ||
            d.game === 'unblockme' ||
            d.game === 'connectdots' ||
            d.game === 'flowfree' ||
            d.game === 'memorymatch' ||
            d.game === 'tripletile' ||
            d.game === 'nutsbolts' ||
            d.game === 'spotdiff' ||
            d.game === 'pipeconnect' ||
            (d.game === 'bubbleshooter' && d.options.targetScore != null && Number(d.options.targetScore) > 0) ||
            (d.game === 'colorlines' && d.options.targetScore != null && Number(d.options.targetScore) > 0) ||
            (d.game === 'columns' && d.options.targetScore != null && Number(d.options.targetScore) > 0) ||
            (d.game === 'tetris' && d.options.targetLines != null && Number(d.options.targetLines) > 0) ||
            (d.game === 'generic' &&
              d.options.completeScore !== undefined &&
              d.options.completeScore !== null &&
              d.options.completeScore !== '');

          return (
            <div key={idx} className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300">
                    Vòng {roundNumber}
                  </span>

                  {/* 5 Muc do kho co san: tu dong highlight selected, tu bo chon neu tu sua thong so */}
                  <div className="flex flex-wrap items-center gap-1 text-[11px]">
                    <span className="text-slate-500 flex items-center gap-1 mr-1">
                      <Gauge className="w-3 h-3" /> Độ khó:
                    </span>
                    {DIFFICULTY_LEVELS.map((lv) => {
                      const isSel = activeDifficulty === lv.key;
                      return (
                        <button
                          key={lv.key}
                          type="button"
                          disabled={disabled}
                          aria-pressed={isSel}
                          onClick={() => applyDifficulty(idx, lv.key)}
                          className={`px-2.5 py-0.5 rounded-md border font-semibold transition cursor-pointer disabled:opacity-40 ${
                            isSel
                              ? lv.activeCls
                              : `bg-slate-950 border-slate-800 text-slate-300 ${lv.idleCls}`
                          }`}
                        >
                          {lv.label}
                        </button>
                      );
                    })}
                    {!activeDifficulty && (
                      <span className="ml-1 px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-400 text-[10px]">
                        Tùy chỉnh
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={disabled || idx === 0}
                    onClick={() => moveRound(idx, -1)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled || idx === drafts.length - 1}
                    onClick={() => moveRound(idx, 1)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled || drafts.length <= 1}
                    onClick={() => {
                      setPickerIdx(null);
                      setDrafts((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Chọn game: mở thư viện có tìm kiếm + lọc thể loại thay vì dropdown dài */}
              <div className="text-xs">
                <label className="text-slate-400 block mb-1">Trò chơi</label>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setPickerIdx(idx)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-cyan-400/70 hover:bg-slate-900 transition text-left cursor-pointer disabled:opacity-50 group"
                >
                  <span className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-lg shrink-0">
                    {getGameMeta(d.game).icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-white truncate">
                        {games.find((g) => g.id === d.game)?.label ?? d.game}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 shrink-0">{d.game}</span>
                    </span>
                    <span className="block text-[11px] text-slate-400 truncate">
                      {getGameMeta(d.game).shortDesc}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 group-hover:bg-slate-700 text-[10px] font-bold text-slate-300 shrink-0">
                    Đổi game <ChevronDown className="w-3 h-3" />
                  </span>
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Thời lượng (giây)</label>
                  <input
                    type="number"
                    min={5}
                    max={1800}
                    disabled={disabled}
                    value={d.durationSec}
                    onChange={(e) => updateDraft(idx, { durationSec: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Chế độ qua vòng</label>
                  <select
                    disabled={disabled || !supportsCompletion}
                    value={supportsCompletion ? d.passMode : 'rank'}
                    onChange={(e) => updateDraft(idx, { passMode: e.target.value as PassMode })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white disabled:opacity-50"
                  >
                    <option value="rank">Xếp hạng (rank)</option>
                    {supportsCompletion && <option value="completion">Hoàn thành sớm nhất (completion)</option>}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Cách tính điểm vòng</label>
                  <select
                    disabled={disabled}
                    value={d.pointsMode}
                    onChange={(e) => updateDraft(idx, { pointsMode: e.target.value as PointsMode })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="rank">Theo thứ hạng (100 → 1)</option>
                    <option value="raw">Điểm thô trực tiếp (raw)</option>
                  </select>
                </div>
              </div>

              {/* Quota Config */}
              <div className="grid sm:grid-cols-3 gap-3 text-xs items-end">
                <div>
                  <label className="text-slate-400 block mb-1">Giới hạn suất đi tiếp</label>
                  <select
                    disabled={disabled}
                    value={d.quotaType}
                    onChange={(e) =>
                      updateDraft(idx, { quotaType: e.target.value as DraftRound['quotaType'] })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="none">Không giới hạn số người</option>
                    <option value="keep">Giữ N người (keep)</option>
                    <option value="keepPercent">Giữ theo % (keepPercent)</option>
                  </select>
                </div>

                {d.quotaType !== 'none' && (
                  <div>
                    <label className="text-slate-400 block mb-1">
                      {d.quotaType === 'keep' ? 'Số người giữ lại' : 'Phần trăm (1-100%)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={d.quotaType === 'keepPercent' ? 100 : 1000}
                      disabled={disabled}
                      value={d.quotaValue}
                      onChange={(e) => updateDraft(idx, { quotaValue: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                )}

                {d.passMode === 'completion' && d.quotaType !== 'none' && (
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer pb-2">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={d.endWhenFull}
                      onChange={(e) => updateDraft(idx, { endWhenFull: e.target.checked })}
                      className="rounded border-slate-600 bg-slate-950 text-indigo-500"
                    />
                    Kết thúc vòng sớm khi đủ suất
                  </label>
                )}
              </div>

              {/* Game-specific options */}
              {d.game === 'jigsaw' && (() => {
                const currentImg = String(d.options.image ?? '');
                const isCustomUrl =
                  currentImg !== '' && !JIGSAW_PRESETS.some((p) => p.url === currentImg);
                const invalidUrl =
                  currentImg !== '' &&
                  !currentImg.startsWith('https://') &&
                  !currentImg.startsWith('/');

                return (
                  <div className="space-y-3 pt-2 border-t border-slate-800/80 text-xs">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-slate-400 block mb-1">Số hàng (2-12)</label>
                        <input
                          type="number"
                          min={2}
                          max={12}
                          disabled={disabled}
                          value={Number(d.options.rows ?? 5)}
                          onChange={(e) => updateOption(idx, 'rows', Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-slate-400 block mb-1">Số cột (2-12)</label>
                        <input
                          type="number"
                          min={2}
                          max={12}
                          disabled={disabled}
                          value={Number(d.options.cols ?? 5)}
                          onChange={(e) => updateOption(idx, 'cols', Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-slate-400 flex items-center gap-1.5 font-semibold">
                        <ImageIcon className="w-3.5 h-3.5 text-cyan-400" /> Chọn ảnh ghép hình Jigsaw
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => updateOption(idx, 'image', '')}
                          className={`rounded-xl p-2 border text-center flex flex-col items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
                            currentImg === ''
                              ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200 ring-1 ring-indigo-400/50'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="w-full aspect-square rounded-lg bg-slate-900 flex items-center justify-center">
                            <Shuffle className="w-5 h-5 text-cyan-400" />
                          </div>
                          <span className="text-[10px] font-semibold leading-tight">Ngẫu nhiên</span>
                        </button>

                        {JIGSAW_PRESETS.map((preset) => {
                          const active = currentImg === preset.url;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              disabled={disabled}
                              onClick={() => updateOption(idx, 'image', preset.url)}
                              className={`rounded-xl p-1.5 border text-center flex flex-col items-center gap-1 transition cursor-pointer disabled:opacity-50 ${
                                active
                                  ? 'bg-cyan-500/20 border-cyan-400 text-white ring-1 ring-cyan-400/50'
                                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                              }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.label}
                                className="w-full aspect-square rounded-lg object-cover bg-slate-900"
                              />
                              <span className="text-[10px] font-semibold leading-tight line-clamp-1">
                                {preset.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <div className="flex-1">
                          <input
                            type="text"
                            disabled={disabled}
                            value={currentImg}
                            maxLength={500}
                            placeholder="Hoặc dán URL ảnh tùy chỉnh (https://... hoặc /puzzles/...)"
                            onChange={(e) => updateOption(idx, 'image', e.target.value)}
                            className={`w-full px-3 py-2 rounded-xl bg-slate-950 border text-white text-xs ${
                              invalidUrl ? 'border-rose-500' : 'border-slate-700'
                            }`}
                          />
                          {invalidUrl && (
                            <div className="text-[11px] text-rose-400 mt-1">
                              Server chỉ chấp nhận URL bắt đầu bằng <code>https://</code> hoặc <code>/</code> (tối đa 500 ký tự).
                            </div>
                          )}
                        </div>
                        {isCustomUrl && !invalidUrl && (
                          <img
                            src={currentImg}
                            alt="Xem trước"
                            className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0 bg-slate-900"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {d.game === 'pikachu' && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số hàng (4-12)</label>
                    <input
                      type="number"
                      min={4}
                      max={12}
                      disabled={disabled}
                      value={Number(d.options.rows ?? 8)}
                      onChange={(e) => updateOption(idx, 'rows', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số cột (4-18)</label>
                    <input
                      type="number"
                      min={4}
                      max={18}
                      disabled={disabled}
                      value={Number(d.options.cols ?? 14)}
                      onChange={(e) => updateOption(idx, 'cols', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số loại Pokémon (4-36)</label>
                    <input
                      type="number"
                      min={4}
                      max={36}
                      disabled={disabled}
                      value={Number(d.options.kinds ?? 20)}
                      onChange={(e) => updateOption(idx, 'kinds', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Hiệu ứng rơi / dồn ô</label>
                    <select
                      disabled={disabled}
                      value={String(d.options.gravity ?? 'none')}
                      onChange={(e) => updateOption(idx, 'gravity', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    >
                      {Object.entries(GRAVITY_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {d.game === 'tetris' && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">
                      Số Lines cần hoàn thành (để trống = không giới hạn)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      disabled={disabled}
                      value={d.options.targetLines == null ? '' : Number(d.options.targetLines)}
                      placeholder="VD: 30"
                      onChange={(e) =>
                        updateOption(idx, 'targetLines', e.target.value ? Number(e.target.value) : null)
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'watersort' && (
                <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số màu (3-12)</label>
                    <input
                      type="number"
                      min={3}
                      max={12}
                      disabled={disabled}
                      value={Number(d.options.colors ?? 7)}
                      onChange={(e) => updateOption(idx, 'colors', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Ống trống (1-3)</label>
                    <input
                      type="number"
                      min={1}
                      max={3}
                      disabled={disabled}
                      value={Number(d.options.emptyTubes ?? 2)}
                      onChange={(e) => updateOption(idx, 'emptyTubes', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số lớp mỗi ống (3-5)</label>
                    <input
                      type="number"
                      min={3}
                      max={5}
                      disabled={disabled}
                      value={Number(d.options.tubeCapacity ?? 4)}
                      onChange={(e) => updateOption(idx, 'tubeCapacity', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'minesweeper' && (
                <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số hàng (6-16)</label>
                    <input
                      type="number"
                      min={6}
                      max={16}
                      disabled={disabled}
                      value={Number(d.options.rows ?? 9)}
                      onChange={(e) => updateOption(idx, 'rows', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số cột (6-16)</label>
                    <input
                      type="number"
                      min={6}
                      max={16}
                      disabled={disabled}
                      value={Number(d.options.cols ?? 9)}
                      onChange={(e) => updateOption(idx, 'cols', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số quả mìn</label>
                    <input
                      type="number"
                      min={4}
                      max={80}
                      disabled={disabled}
                      value={Number(d.options.mines ?? 10)}
                      onChange={(e) => updateOption(idx, 'mines', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'sudoku' && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số ô gợi ý ban đầu (20-60 / 81 ô)</label>
                    <input
                      type="number"
                      min={20}
                      max={60}
                      disabled={disabled}
                      value={Number(d.options.clues ?? 36)}
                      onChange={(e) => updateOption(idx, 'clues', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Sai tối đa bao nhiêu lần thì bị loại (1-10)</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      disabled={disabled}
                      value={Number(d.options.maxMistakes ?? 3)}
                      onChange={(e) => updateOption(idx, 'maxMistakes', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {(d.game === 'sokoban' || d.game === 'unblockme') && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số màn cần vượt qua</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      disabled={disabled}
                      value={Number(d.options.levels ?? 3)}
                      onChange={(e) => updateOption(idx, 'levels', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Nhóm độ khó màn chơi</label>
                    <select
                      disabled={disabled}
                      value={String(d.options.difficulty ?? 'medium')}
                      onChange={(e) => updateOption(idx, 'difficulty', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value="easy">Dễ</option>
                      <option value="normal">Bình thường</option>
                      <option value="medium">Trung bình</option>
                      <option value="hard">Khó</option>
                      <option value="extreme">Cực khó</option>
                    </select>
                  </div>
                </div>
              )}

              {d.game === 'columns' && (
                <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Điểm mục tiêu (để trống = không giới hạn)</label>
                    <input
                      type="number"
                      min={300}
                      max={100000}
                      step={100}
                      disabled={disabled}
                      value={d.options.targetScore == null ? '' : Number(d.options.targetScore)}
                      placeholder="VD: 3000"
                      onChange={(e) =>
                        updateOption(idx, 'targetScore', e.target.value ? Number(e.target.value) : null)
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số loại ngọc (4-7)</label>
                    <input
                      type="number"
                      min={4}
                      max={7}
                      disabled={disabled}
                      value={Number(d.options.kinds ?? 6)}
                      onChange={(e) => updateOption(idx, 'kinds', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Tốc độ rơi ban đầu (1-5)</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      disabled={disabled}
                      value={Number(d.options.speedLevel ?? 2)}
                      onChange={(e) => updateOption(idx, 'speedLevel', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'connectdots' && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số màn cần giải (1-8)</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      disabled={disabled}
                      value={Number(d.options.levels ?? 3)}
                      onChange={(e) => updateOption(idx, 'levels', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Kích thước lưới N×N (5-8)</label>
                    <input
                      type="number"
                      min={5}
                      max={8}
                      disabled={disabled}
                      value={Number(d.options.gridSize ?? 6)}
                      onChange={(e) => updateOption(idx, 'gridSize', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'flowfree' && (
                <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Kiểu bàn chơi</label>
                    <select
                      disabled={disabled}
                      value={String(d.options.variant ?? 'square')}
                      onChange={(e) => {
                        const v = e.target.value;
                        const gs = Number(d.options.gridSize ?? 6);
                        updateDraft(idx, {
                          options: {
                            ...d.options,
                            variant: v,
                            gridSize: v === 'hex' ? Math.min(7, gs) : gs,
                          },
                        });
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value="square">Vuông (4 hướng)</option>
                      <option value="bridge">Cầu vượt (được cắt nhau)</option>
                      <option value="hex">Lục giác (6 hướng)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số màn cần giải (1-8)</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      disabled={disabled}
                      value={Number(d.options.levels ?? 3)}
                      onChange={(e) => updateOption(idx, 'levels', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">
                      Kích thước lưới N×N (5-{d.options.variant === 'hex' ? 7 : 8})
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={d.options.variant === 'hex' ? 7 : 8}
                      disabled={disabled}
                      value={Number(d.options.gridSize ?? 6)}
                      onChange={(e) => updateOption(idx, 'gridSize', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'memorymatch' && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80 items-end">
                  <div>
                    <label className="text-slate-400 block mb-1">Số cặp hình (6-30)</label>
                    <input
                      type="number"
                      min={6}
                      max={30}
                      disabled={disabled}
                      value={Number(d.options.pairs ?? 14)}
                      onChange={(e) => updateOption(idx, 'pairs', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 pb-2">
                    Bộ bài được xáo theo seed chung của vòng, mọi người chơi cùng một bộ. Ghép hết toàn bộ cặp để hoàn thành.
                  </p>
                </div>
              )}

              {d.game === 'colorlines' && (
                <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Điểm mục tiêu (để trống = không giới hạn)</label>
                    <input
                      type="number"
                      min={30}
                      max={5000}
                      step={10}
                      disabled={disabled}
                      value={d.options.targetScore == null ? '' : Number(d.options.targetScore)}
                      placeholder="VD: 150"
                      onChange={(e) =>
                        updateOption(idx, 'targetScore', e.target.value ? Number(e.target.value) : null)
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số màu bi (5-7)</label>
                    <input
                      type="number"
                      min={5}
                      max={7}
                      disabled={disabled}
                      value={Number(d.options.colors ?? 7)}
                      onChange={(e) => updateOption(idx, 'colors', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số bi tối thiểu để ăn (4-5)</label>
                    <input
                      type="number"
                      min={4}
                      max={5}
                      disabled={disabled}
                      value={Number(d.options.minLine ?? 5)}
                      onChange={(e) => updateOption(idx, 'minLine', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'tripletile' && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số bộ 3 ô (6-40)</label>
                    <input
                      type="number"
                      min={6}
                      max={40}
                      disabled={disabled}
                      value={Number(d.options.totalTriplets ?? 18)}
                      onChange={(e) => updateOption(idx, 'totalTriplets', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số loại hình (4-18)</label>
                    <input
                      type="number"
                      min={4}
                      max={18}
                      disabled={disabled}
                      value={Number(d.options.kinds ?? 10)}
                      onChange={(e) => updateOption(idx, 'kinds', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'nutsbolts' && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số màn (1-8)</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      disabled={disabled}
                      value={Number(d.options.levels ?? 3)}
                      onChange={(e) => updateOption(idx, 'levels', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Độ phức tạp thanh khóa</label>
                    <select
                      disabled={disabled}
                      value={String(d.options.difficulty ?? 'medium')}
                      onChange={(e) => updateOption(idx, 'difficulty', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value="easy">Dễ (ít thanh)</option>
                      <option value="normal">Bình thường</option>
                      <option value="medium">Trung bình</option>
                      <option value="hard">Khó (nhiều tầng khóa)</option>
                      <option value="extreme">Cực khó</option>
                    </select>
                  </div>
                </div>
              )}

              {d.game === 'spotdiff' && (
                <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số màn tranh (1-10)</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      disabled={disabled}
                      value={Number(d.options.levels ?? 3)}
                      onChange={(e) => updateOption(idx, 'levels', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Ưu tiên số điểm khác/màn (3-7)</label>
                    <input
                      type="number"
                      min={3}
                      max={7}
                      disabled={disabled}
                      value={Number(d.options.diffsPerLevel ?? 5)}
                      onChange={(e) => updateOption(idx, 'diffsPerLevel', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Bấm nhầm tối đa (2-15)</label>
                    <input
                      type="number"
                      min={2}
                      max={15}
                      disabled={disabled}
                      value={Number(d.options.maxMistakes ?? 5)}
                      onChange={(e) => updateOption(idx, 'maxMistakes', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'bubbleshooter' && (
                <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Điểm mục tiêu (để trống = không giới hạn)</label>
                    <input
                      type="number"
                      min={200}
                      max={50000}
                      step={100}
                      disabled={disabled}
                      value={d.options.targetScore == null ? '' : Number(d.options.targetScore)}
                      placeholder="VD: 1500"
                      onChange={(e) =>
                        updateOption(idx, 'targetScore', e.target.value ? Number(e.target.value) : null)
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số màu bóng (4-7)</label>
                    <input
                      type="number"
                      min={4}
                      max={7}
                      disabled={disabled}
                      value={Number(d.options.colors ?? 5)}
                      onChange={(e) => updateOption(idx, 'colors', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Số hàng bóng ban đầu (3-7)</label>
                    <input
                      type="number"
                      min={3}
                      max={7}
                      disabled={disabled}
                      value={Number(d.options.initialRows ?? 5)}
                      onChange={(e) => updateOption(idx, 'initialRows', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'pipeconnect' && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số màn (1-8)</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      disabled={disabled}
                      value={Number(d.options.levels ?? 3)}
                      onChange={(e) => updateOption(idx, 'levels', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Kích thước lưới N×N (4-7)</label>
                    <input
                      type="number"
                      min={4}
                      max={7}
                      disabled={disabled}
                      value={Number(d.options.gridSize ?? 5)}
                      onChange={(e) => updateOption(idx, 'gridSize', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}

              {d.game === 'mathblitz' && (
                <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Số câu hỏi (5-100)</label>
                    <input
                      type="number"
                      min={5}
                      max={100}
                      disabled={disabled}
                      value={Number(d.options.targetCount ?? 25)}
                      onChange={(e) => updateOption(idx, 'targetCount', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Giới hạn số (10-500)</label>
                    <input
                      type="number"
                      min={10}
                      max={500}
                      disabled={disabled}
                      value={Number(d.options.maxNumber ?? 50)}
                      onChange={(e) => updateOption(idx, 'maxNumber', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Phép tính</label>
                    <select
                      disabled={disabled}
                      value={String(d.options.ops ?? 'basic')}
                      onChange={(e) => updateOption(idx, 'ops', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    >
                      <option value="addsub">Cộng & Trừ (+ -)</option>
                      <option value="basic">Cộng, Trừ, Nhân (+ - ×)</option>
                      <option value="all">Cả 4 phép tính (+ - × ÷)</option>
                    </select>
                  </div>
                </div>
              )}

              {d.game === 'generic' && (
                <div className="grid sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <label className="text-slate-400 block mb-1">Client ID</label>
                    <input
                      type="text"
                      disabled={disabled}
                      value={String(d.options.client ?? 'memory-match')}
                      onChange={(e) => updateOption(idx, 'client', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Tiêu đề hiển thị</label>
                    <input
                      type="text"
                      disabled={disabled}
                      value={String(d.options.title ?? '')}
                      onChange={(e) => updateOption(idx, 'title', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Điểm hoàn thành (để trống = không)</label>
                    <input
                      type="number"
                      min={1}
                      disabled={disabled}
                      value={d.options.completeScore == null ? '' : Number(d.options.completeScore)}
                      onChange={(e) =>
                        updateOption(idx, 'completeScore', e.target.value ? Number(e.target.value) : null)
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Max điểm/giây</label>
                    <input
                      type="number"
                      min={1}
                      disabled={disabled}
                      value={Number(d.options.maxScorePerSec ?? 10)}
                      onChange={(e) => updateOption(idx, 'maxScorePerSec', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Max điểm tổng</label>
                    <input
                      type="number"
                      min={1}
                      disabled={disabled}
                      value={Number(d.options.maxScore ?? 1000)}
                      onChange={(e) => updateOption(idx, 'maxScore', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Params JSON</label>
                    <input
                      type="text"
                      disabled={disabled}
                      value={d.paramsJson}
                      onChange={(e) => updateDraft(idx, { paramsJson: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          disabled={disabled}
          onClick={addRound}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <Plus className="w-4 h-4" /> Thêm vòng mới
        </button>

        <button
          type="button"
          disabled={disabled || saving || drafts.length === 0}
          onClick={handleSave}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <Save className="w-4 h-4" /> {saving ? 'Đang lưu...' : 'Lưu cấu hình các vòng'}
        </button>
      </div>

      <GamePickerModal
        open={pickerIdx !== null}
        games={games}
        currentGameId={pickerIdx !== null ? drafts[pickerIdx]?.game ?? '' : ''}
        roundNumber={pickerIdx !== null ? roundIndex + 2 + pickerIdx : 1}
        onSelect={(gameId) => {
          if (pickerIdx !== null) changeGame(pickerIdx, gameId);
        }}
        onClose={() => setPickerIdx(null)}
      />
    </div>
  );
}

import type { DifficultyKey } from './types';

export interface PresetData {
  durationSec: number;
  options: Record<string, unknown>;
}

/** Bảng preset độ khó cho từng trò chơi (dữ liệu thuần). */
export const PRESET_TABLES: Record<string, Record<DifficultyKey, PresetData>> = {
  jigsaw: {
    easy: { durationSec: 120, options: { rows: 3, cols: 3 } },
    normal: { durationSec: 180, options: { rows: 4, cols: 4 } },
    medium: { durationSec: 240, options: { rows: 5, cols: 5 } },
    hard: { durationSec: 300, options: { rows: 6, cols: 6 } },
    extreme: { durationSec: 420, options: { rows: 8, cols: 8 } },
  },
  pikachu: {
    easy: { durationSec: 150, options: { rows: 6, cols: 10, kinds: 12, gravity: 'none' } },
    normal: { durationSec: 180, options: { rows: 8, cols: 12, kinds: 18, gravity: 'down' } },
    medium: { durationSec: 210, options: { rows: 8, cols: 14, kinds: 22, gravity: 'left' } },
    hard: { durationSec: 240, options: { rows: 10, cols: 16, kinds: 28, gravity: 'center-v' } },
    extreme: { durationSec: 300, options: { rows: 10, cols: 18, kinds: 34, gravity: 'diag-dl' } },
  },
  tetris: {
    easy: { durationSec: 150, options: { targetLines: 10 } },
    normal: { durationSec: 180, options: { targetLines: 20 } },
    medium: { durationSec: 210, options: { targetLines: 30 } },
    hard: { durationSec: 240, options: { targetLines: 40 } },
    extreme: { durationSec: 300, options: { targetLines: 60 } },
  },
  watersort: {
    easy: { durationSec: 120, options: { colors: 4, emptyTubes: 2, tubeCapacity: 4 } },
    normal: { durationSec: 150, options: { colors: 6, emptyTubes: 2, tubeCapacity: 4 } },
    medium: { durationSec: 180, options: { colors: 8, emptyTubes: 2, tubeCapacity: 4 } },
    hard: { durationSec: 240, options: { colors: 10, emptyTubes: 2, tubeCapacity: 4 } },
    extreme: { durationSec: 300, options: { colors: 12, emptyTubes: 2, tubeCapacity: 5 } },
  },
  minesweeper: {
    easy: { durationSec: 120, options: { rows: 8, cols: 8, mines: 8 } },
    normal: { durationSec: 180, options: { rows: 9, cols: 9, mines: 10 } },
    medium: { durationSec: 210, options: { rows: 10, cols: 10, mines: 15 } },
    hard: { durationSec: 270, options: { rows: 12, cols: 12, mines: 24 } },
    extreme: { durationSec: 330, options: { rows: 14, cols: 14, mines: 38 } },
  },
  sudoku: {
    easy: { durationSec: 180, options: { clues: 46, maxMistakes: 5 } },
    normal: { durationSec: 240, options: { clues: 38, maxMistakes: 3 } },
    medium: { durationSec: 300, options: { clues: 32, maxMistakes: 3 } },
    hard: { durationSec: 360, options: { clues: 27, maxMistakes: 2 } },
    extreme: { durationSec: 420, options: { clues: 22, maxMistakes: 1 } },
  },
  sokoban: {
    easy: { durationSec: 120, options: { levels: 2, difficulty: 'easy' } },
    normal: { durationSec: 150, options: { levels: 3, difficulty: 'normal' } },
    medium: { durationSec: 180, options: { levels: 3, difficulty: 'medium' } },
    hard: { durationSec: 240, options: { levels: 4, difficulty: 'hard' } },
    extreme: { durationSec: 300, options: { levels: 5, difficulty: 'extreme' } },
  },
  unblockme: {
    easy: { durationSec: 120, options: { levels: 3, difficulty: 'easy' } },
    normal: { durationSec: 150, options: { levels: 4, difficulty: 'normal' } },
    medium: { durationSec: 180, options: { levels: 4, difficulty: 'medium' } },
    hard: { durationSec: 240, options: { levels: 5, difficulty: 'hard' } },
    extreme: { durationSec: 300, options: { levels: 6, difficulty: 'extreme' } },
  },
  columns: {
    easy: { durationSec: 120, options: { targetScore: 1500, kinds: 5, speedLevel: 1 } },
    normal: { durationSec: 150, options: { targetScore: 2500, kinds: 5, speedLevel: 2 } },
    medium: { durationSec: 150, options: { targetScore: 3500, kinds: 6, speedLevel: 2 } },
    hard: { durationSec: 180, options: { targetScore: 5000, kinds: 6, speedLevel: 3 } },
    extreme: { durationSec: 180, options: { targetScore: 7000, kinds: 7, speedLevel: 4 } },
  },
  connectdots: {
    easy: { durationSec: 120, options: { levels: 2, gridSize: 5, difficulty: 'easy' } },
    normal: { durationSec: 150, options: { levels: 3, gridSize: 6, difficulty: 'normal' } },
    medium: { durationSec: 180, options: { levels: 3, gridSize: 6, difficulty: 'medium' } },
    hard: { durationSec: 210, options: { levels: 4, gridSize: 7, difficulty: 'hard' } },
    extreme: { durationSec: 270, options: { levels: 5, gridSize: 8, difficulty: 'extreme' } },
  },
  memorymatch: {
    easy: { durationSec: 90, options: { pairs: 6 } },
    normal: { durationSec: 120, options: { pairs: 10 } },
    medium: { durationSec: 150, options: { pairs: 14 } },
    hard: { durationSec: 180, options: { pairs: 20 } },
    extreme: { durationSec: 240, options: { pairs: 28 } },
  },
  colorlines: {
    easy: { durationSec: 150, options: { targetScore: 80, colors: 5, minLine: 4 } },
    normal: { durationSec: 180, options: { targetScore: 120, colors: 6, minLine: 5 } },
    medium: { durationSec: 240, options: { targetScore: 160, colors: 7, minLine: 5 } },
    hard: { durationSec: 300, options: { targetScore: 240, colors: 7, minLine: 5 } },
    extreme: { durationSec: 360, options: { targetScore: 350, colors: 7, minLine: 5 } },
  },
  tripletile: {
    easy: { durationSec: 120, options: { totalTriplets: 10, kinds: 6 } },
    normal: { durationSec: 150, options: { totalTriplets: 14, kinds: 8 } },
    medium: { durationSec: 180, options: { totalTriplets: 18, kinds: 10 } },
    hard: { durationSec: 240, options: { totalTriplets: 24, kinds: 13 } },
    extreme: { durationSec: 300, options: { totalTriplets: 30, kinds: 16 } },
  },
  nutsbolts: {
    easy: { durationSec: 120, options: { levels: 2, difficulty: 'easy' } },
    normal: { durationSec: 150, options: { levels: 3, difficulty: 'normal' } },
    medium: { durationSec: 180, options: { levels: 3, difficulty: 'medium' } },
    hard: { durationSec: 210, options: { levels: 4, difficulty: 'hard' } },
    extreme: { durationSec: 270, options: { levels: 5, difficulty: 'extreme' } },
  },
  spotdiff: {
    easy: { durationSec: 120, options: { levels: 2, diffsPerLevel: 4, maxMistakes: 8 } },
    normal: { durationSec: 150, options: { levels: 3, diffsPerLevel: 4, maxMistakes: 6 } },
    medium: { durationSec: 180, options: { levels: 3, diffsPerLevel: 5, maxMistakes: 5 } },
    hard: { durationSec: 210, options: { levels: 4, diffsPerLevel: 6, maxMistakes: 4 } },
    extreme: { durationSec: 240, options: { levels: 4, diffsPerLevel: 7, maxMistakes: 3 } },
  },
  bubbleshooter: {
    easy: { durationSec: 150, options: { targetScore: 800, colors: 4, initialRows: 4 } },
    normal: { durationSec: 180, options: { targetScore: 1200, colors: 5, initialRows: 4 } },
    medium: { durationSec: 180, options: { targetScore: 1500, colors: 5, initialRows: 5 } },
    hard: { durationSec: 240, options: { targetScore: 2200, colors: 6, initialRows: 6 } },
    extreme: { durationSec: 300, options: { targetScore: 3200, colors: 7, initialRows: 6 } },
  },
  pipeconnect: {
    easy: { durationSec: 120, options: { levels: 2, gridSize: 4, difficulty: 'easy' } },
    normal: { durationSec: 150, options: { levels: 3, gridSize: 5, difficulty: 'normal' } },
    medium: { durationSec: 180, options: { levels: 3, gridSize: 5, difficulty: 'medium' } },
    hard: { durationSec: 210, options: { levels: 4, gridSize: 6, difficulty: 'hard' } },
    extreme: { durationSec: 270, options: { levels: 5, gridSize: 7, difficulty: 'extreme' } },
  },
  mathblitz: {
    easy: { durationSec: 60, options: { targetCount: 15, maxNumber: 20, ops: 'addsub' } },
    normal: { durationSec: 80, options: { targetCount: 20, maxNumber: 40, ops: 'basic' } },
    medium: { durationSec: 90, options: { targetCount: 25, maxNumber: 60, ops: 'basic' } },
    hard: { durationSec: 120, options: { targetCount: 35, maxNumber: 99, ops: 'all' } },
    extreme: { durationSec: 150, options: { targetCount: 50, maxNumber: 200, ops: 'all' } },
  },
  tapfast: {
    easy: { durationSec: 10, options: {} },
    normal: { durationSec: 15, options: {} },
    medium: { durationSec: 20, options: {} },
    hard: { durationSec: 30, options: {} },
    extreme: { durationSec: 45, options: {} },
  },
  blockblast: {
    easy: { durationSec: 120, options: { targetScore: 800, gridSize: 8 } },
    normal: { durationSec: 150, options: { targetScore: 1200, gridSize: 8 } },
    medium: { durationSec: 180, options: { targetScore: 1800, gridSize: 8 } },
    hard: { durationSec: 240, options: { targetScore: 2800, gridSize: 9 } },
    extreme: { durationSec: 300, options: { targetScore: 4500, gridSize: 10 } },
  },
  game2048: {
    easy: { durationSec: 120, options: { targetTile: 256, gridSize: 4 } },
    normal: { durationSec: 150, options: { targetTile: 512, gridSize: 4 } },
    medium: { durationSec: 180, options: { targetTile: 1024, gridSize: 4 } },
    hard: { durationSec: 240, options: { targetTile: 2048, gridSize: 4 } },
    extreme: { durationSec: 300, options: { targetTile: 4096, gridSize: 4 } },
  },
  slidingpuzzle: {
    easy: { durationSec: 120, options: { levels: 2, gridSize: 3 } },
    normal: { durationSec: 150, options: { levels: 2, gridSize: 4 } },
    medium: { durationSec: 180, options: { levels: 3, gridSize: 4 } },
    hard: { durationSec: 240, options: { levels: 4, gridSize: 4 } },
    extreme: { durationSec: 300, options: { levels: 3, gridSize: 5 } },
  },
  schulte: {
    easy: { durationSec: 90, options: { levels: 1, gridSize: 4 } },
    normal: { durationSec: 120, options: { levels: 2, gridSize: 5 } },
    medium: { durationSec: 150, options: { levels: 3, gridSize: 5 } },
    hard: { durationSec: 180, options: { levels: 3, gridSize: 6 } },
    extreme: { durationSec: 240, options: { levels: 4, gridSize: 7 } },
  },
  oddoneout: {
    easy: { durationSec: 60, options: { targetCount: 15, mode: 'visual' } },
    normal: { durationSec: 80, options: { targetCount: 20, mode: 'mixed' } },
    medium: { durationSec: 90, options: { targetCount: 25, mode: 'mixed' } },
    hard: { durationSec: 110, options: { targetCount: 35, mode: 'mixed' } },
    extreme: { durationSec: 130, options: { targetCount: 50, mode: 'stroop' } },
  },
  chimptest: {
    easy: { durationSec: 90, options: { levels: 4, startCount: 3 } },
    normal: { durationSec: 120, options: { levels: 5, startCount: 4 } },
    medium: { durationSec: 120, options: { levels: 6, startCount: 4 } },
    hard: { durationSec: 150, options: { levels: 8, startCount: 5 } },
    extreme: { durationSec: 180, options: { levels: 10, startCount: 6 } },
  },
  tangram: {
    easy: { durationSec: 120, options: { levels: 2 } },
    normal: { durationSec: 150, options: { levels: 3 } },
    medium: { durationSec: 180, options: { levels: 3 } },
    hard: { durationSec: 240, options: { levels: 4 } },
    extreme: { durationSec: 300, options: { levels: 6 } },
  },
};

/** Preset Flow Free: lưới vuông và cỡ khối lập phương riêng. */
export const FLOWFREE_PRESETS: Record<
  DifficultyKey,
  { levels: number; gridSize: number; cubeSize: number; difficulty: DifficultyKey; durationSec: number }
> = {
  easy: { levels: 2, gridSize: 5, cubeSize: 2, difficulty: 'easy', durationSec: 120 },
  normal: { levels: 3, gridSize: 6, cubeSize: 3, difficulty: 'normal', durationSec: 150 },
  medium: { levels: 3, gridSize: 6, cubeSize: 3, difficulty: 'medium', durationSec: 180 },
  hard: { levels: 4, gridSize: 7, cubeSize: 4, difficulty: 'hard', durationSec: 210 },
  extreme: { levels: 5, gridSize: 8, cubeSize: 4, difficulty: 'extreme', durationSec: 270 },
};

/** Preset trò chơi tổng quát (generic) theo số cặp. */
export const GENERIC_PRESETS: Record<DifficultyKey, { pairs: number; durationSec: number }> = {
  easy: { pairs: 6, durationSec: 90 },
  normal: { pairs: 10, durationSec: 120 },
  medium: { pairs: 14, durationSec: 150 },
  hard: { pairs: 20, durationSec: 210 },
  extreme: { pairs: 28, durationSec: 270 },
};


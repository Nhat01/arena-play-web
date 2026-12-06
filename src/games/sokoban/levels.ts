import { createRng } from '../../shared/rng';
import type { LevelState } from './types';

// Đã kiểm chứng giải được 100% bằng BFS
export const SOKOBAN_BANK: Array<{ tier: number; grid: string[] }> = [
  { tier: 1, grid: ['#######', '#     #', '# #   #', '#.$.$ #', '# #@  #', '#######'] },
  { tier: 1, grid: ['#######', '##@# ##', '#  $ .#', '#  #  #', '# $.  #', '#######'] },
  { tier: 1, grid: ['#######', '#   $.#', '# $@ ##', '###.  #', '#    ##', '#######'] },
  { tier: 1, grid: ['#######', '# . . #', '# $ $ #', '#  @  #', '#######'] },
  { tier: 2, grid: ['########', '# #    #', '#   # $#', '#    #.#', '# * @  #', '#*     #', '########'] },
  { tier: 2, grid: ['########', '#  @$. #', '#* # # #', '#      #', '#      #', '# $.   #', '########'] },
  { tier: 2, grid: ['########', '#   # *#', '#$     #', '#.   #*#', '##     #', '#     @#', '########'] },
  { tier: 2, grid: ['########', '#.   @ #', '# #$ $.#', '#     ##', '# #  # #', '#   *# #', '########'] },
  { tier: 3, grid: ['########', '#   @  #', '#  #   #', '#  . ###', '# $    #', '# $.  *#', '########'] },
  { tier: 3, grid: ['########', '#* @#  #', '#  $ ..#', '#   #  #', '#     $#', '#      #', '########'] },
  { tier: 3, grid: ['########', '#@   .##', '#   #  #', '# .  $ #', '#  *$  #', '#    # #', '########'] },
  { tier: 3, grid: ['########', '## @   #', '#  $ # #', '#$.    #', '#.     #', '#  *  *#', '########'] },
  { tier: 3, grid: ['########', '# . .  #', '# $  @*#', '##  $  #', '#  #  $#', '# #   .#', '########'] },
];

/** Chuyển lưới ký tự thành trạng thái màn chơi. */
export function parseLevel(grid: string[]): LevelState {
  const rows = grid.length;
  const cols = grid[0].length;
  const walls = Array.from({ length: rows }, () => Array(cols).fill(false));
  const goals = new Set<string>();
  const boxes = new Set<string>();
  let player = { r: 1, c: 1 };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = grid[r][c];
      const key = `${r},${c}`;
      if (ch === '#') walls[r][c] = true;
      if (ch === '.' || ch === '+' || ch === '*') goals.add(key);
      if (ch === '$' || ch === '*') boxes.add(key);
      if (ch === '@' || ch === '+') player = { r, c };
    }
  }
  return { rows, cols, walls, goals, player, boxes };
}

/** Chọn danh sách màn theo độ khó và seed. */
export function selectSokobanLevels(seed: number, totalLevels: number, difficulty: string): string[][] {
  const rng = createRng(seed);
  const pool =
    difficulty === 'easy'
      ? SOKOBAN_BANK.filter((x) => x.tier <= 2)
      : difficulty === 'normal'
        ? SOKOBAN_BANK.filter((x) => x.tier <= 2)
        : difficulty === 'hard' || difficulty === 'extreme'
          ? SOKOBAN_BANK.filter((x) => x.tier >= 2)
          : SOKOBAN_BANK;
  const shuffled = rng.shuffle(pool);
  const out: string[][] = [];
  for (let i = 0; i < totalLevels; i++) {
    out.push(shuffled[i % shuffled.length].grid);
  }
  return out;
}

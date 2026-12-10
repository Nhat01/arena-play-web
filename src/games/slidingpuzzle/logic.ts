import { createRng } from '../../shared/rng';

export function countInversions(board: readonly number[]): number {
  let inv = 0;
  for (let i = 0; i < board.length; i++) {
    const a = board[i];
    if (a === 0) continue;
    for (let j = i + 1; j < board.length; j++) {
      const b = board[j];
      if (b !== 0 && a > b) inv++;
    }
  }
  return inv;
}

export function isSolvableBoard(board: readonly number[], size: number): boolean {
  const emptyIdx = board.indexOf(0);
  if (emptyIdx < 0) return false;
  const inv = countInversions(board);
  if (size % 2 === 1) {
    return inv % 2 === 0;
  }
  const emptyRowFromBottom = size - Math.floor(emptyIdx / size);
  return (inv + emptyRowFromBottom) % 2 === 1;
}

export function isSolvedBoard(board: readonly number[]): boolean {
  const totalTiles = board.length - 1;
  for (let i = 0; i < totalTiles; i++) {
    if (board[i] !== i + 1) return false;
  }
  return board[totalTiles] === 0;
}

export function countCorrectTiles(board: readonly number[]): number {
  let count = 0;
  for (let i = 0; i < board.length - 1; i++) {
    if (board[i] === i + 1) count++;
  }
  return count;
}

export function createSlidingBoard(seed: number, size: number, levelIdx: number): number[] {
  const rng = createRng(seed + levelIdx * 7919 + size * 131);
  const total = size * size;
  const solved = Array.from({ length: total }, (_, i) => (i + 1 === total ? 0 : i + 1));

  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = rng.shuffle(solved);
    if (!isSolvableBoard(candidate, size)) {
      const a = candidate[0] === 0 ? 1 : 0;
      const b = candidate[a + 1] === 0 ? a + 2 : a + 1;
      [candidate[a], candidate[b]] = [candidate[b], candidate[a]];
    }
    if (!isSolvedBoard(candidate) && countCorrectTiles(candidate) <= Math.max(2, total - 4)) {
      return candidate;
    }
  }
  // Fallback bảo đảm luôn hợp lệ và chưa giải sẵn
  const fallback = solved.slice();
  [fallback[total - 2], fallback[total - 1]] = [fallback[total - 1], fallback[total - 2]];
  [fallback[0], fallback[1]] = [fallback[1], fallback[0]];
  [fallback[2], fallback[3]] = [fallback[3], fallback[2]];
  return fallback;
}

/**
 * Kiểm tra xem ô tại idx có nằm cùng hàng hoặc cùng cột với ô trống (0) hay không.
 * Hỗ trợ trượt 1 ô hoặc đẩy cả đoạn hàng/cột về phía ô trống trong 1 lần chạm.
 */
export function canSlideTile(board: readonly number[], size: number, tileIdx: number): boolean {
  const emptyIdx = board.indexOf(0);
  if (emptyIdx < 0 || tileIdx === emptyIdx || tileIdx < 0 || tileIdx >= board.length) return false;
  const er = Math.floor(emptyIdx / size);
  const ec = emptyIdx % size;
  const tr = Math.floor(tileIdx / size);
  const tc = tileIdx % size;
  return er === tr || ec === tc;
}

export function isAdjacentToEmpty(board: readonly number[], size: number, tileIdx: number): boolean {
  const emptyIdx = board.indexOf(0);
  if (emptyIdx < 0 || tileIdx < 0 || tileIdx >= board.length) return false;
  const er = Math.floor(emptyIdx / size);
  const ec = emptyIdx % size;
  const tr = Math.floor(tileIdx / size);
  const tc = tileIdx % size;
  return Math.abs(er - tr) + Math.abs(ec - tc) === 1;
}

export function slideTileAt(board: readonly number[], size: number, tileIdx: number): number[] | null {
  if (!canSlideTile(board, size, tileIdx)) return null;
  const emptyIdx = board.indexOf(0);
  const er = Math.floor(emptyIdx / size);
  const ec = emptyIdx % size;
  const tr = Math.floor(tileIdx / size);
  const tc = tileIdx % size;

  const next = board.slice();
  if (er === tr) {
    const step = tc < ec ? -1 : 1;
    for (let c = ec; c !== tc; c += step) {
      next[er * size + c] = next[er * size + c + step];
    }
    next[tileIdx] = 0;
  } else {
    const step = tr < er ? -1 : 1;
    for (let r = er; r !== tr; r += step) {
      next[r * size + ec] = next[(r + step) * size + ec];
    }
    next[tileIdx] = 0;
  }
  return next;
}

export type SlideDir = 'up' | 'down' | 'left' | 'right';

export function slideByDirection(board: readonly number[], size: number, dir: SlideDir): number[] | null {
  const emptyIdx = board.indexOf(0);
  if (emptyIdx < 0) return null;
  const er = Math.floor(emptyIdx / size);
  const ec = emptyIdx % size;
  // Di chuyển ô nằm đối diện hướng vuốt vào ô trống (vd: vuốt lên => đẩy ô bên dưới ô trống lên)
  let tr = er;
  let tc = ec;
  if (dir === 'up') tr = er + 1;
  else if (dir === 'down') tr = er - 1;
  else if (dir === 'left') tc = ec + 1;
  else if (dir === 'right') tc = ec - 1;
  if (tr < 0 || tr >= size || tc < 0 || tc >= size) return null;
  return slideTileAt(board, size, tr * size + tc);
}

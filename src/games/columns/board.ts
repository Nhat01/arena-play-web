/** Tìm tất cả ô nằm trong chuỗi >= 3 cùng màu theo 4 hướng (ngang, dọc, 2 chéo). */
export function findMatches(board: number[][], rows: number, cols: number): Set<string> {
  const matched = new Set<string>();
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = board[r][c];
      if (!k) continue;
      for (const [dr, dc] of dirs) {
        const line: Array<[number, number]> = [[r, c]];
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] === k) {
          line.push([nr, nc]);
          nr += dr;
          nc += dc;
        }
        if (line.length >= 3) {
          for (const [lr, lc] of line) matched.add(`${lr},${lc}`);
        }
      }
    }
  }
  return matched;
}

export function applyGravityBoard(board: number[][], rows: number, cols: number): number[][] {
  const next = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let c = 0; c < cols; c++) {
    let writeR = rows - 1;
    for (let r = rows - 1; r >= 0; r--) {
      if (board[r][c] > 0) {
        next[writeR--][c] = board[r][c];
      }
    }
  }
  return next;
}

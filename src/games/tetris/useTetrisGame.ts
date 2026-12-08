import { useCallback, useEffect, useRef, useState } from 'react';
import { createRng, type SeededRng } from '../../shared/rng';
import { getTetrisClearText } from '../tier1Logic';
import { COLORS, PIECES, SHAPES, rotateMatrix } from './pieces';
import {
  createTetrisVfx,
  drawTetrisFrame,
  spawnTetrisParticle,
  stepTetrisVfx,
} from './render';
import type {
  PieceType,
  TetrisAction,
  TetrisGameProps,
  TetrisGameState,
  TetrisHud,
} from './types';

const CELL_SIZE = 26;

/** Toàn bộ vòng lặp trò chơi Tetris: sinh gạch, khóa gạch, hiệu ứng Canvas và xử lý phím. */
export function useTetrisGame({ config, disabled, onScoreChange, onFinish }: TetrisGameProps) {
  const { seed, cols = 10, rows = 20, targetLines = null } = config;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [hud, setHud] = useState<TetrisHud>({
    score: 0,
    lines: 0,
    level: 1,
    combo: 0,
    hold: null,
    next: [],
    gameOver: false,
    completed: false,
  });

  const gameRef = useRef<TetrisGameState | null>(null);

  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const submitValue = useCallback(
    (score: number, lines: number) => (targetLines != null ? lines : score),
    [targetLines],
  );

  const refillQueue = useCallback((queue: PieceType[], rng: SeededRng) => {
    while (queue.length < 7) {
      queue.push(...rng.shuffle(PIECES));
    }
  }, []);

  const collides = useCallback(
    (board: (PieceType | null)[][], shape: number[][], px: number, py: number) => {
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (!shape[r][c]) continue;
          const nx = px + c;
          const ny = py + r;
          if (nx < 0 || nx >= cols || ny >= rows) return true;
          if (ny >= 0 && board[ny][nx]) return true;
        }
      }
      return false;
    },
    [cols, rows],
  );

  const syncHud = useCallback((g: TetrisGameState) => {
    setHud({
      score: g.score,
      lines: g.lines,
      level: 1 + Math.floor(g.lines / 10),
      combo: g.combo,
      hold: g.hold,
      next: g.queue.slice(0, 3),
      gameOver: g.gameOver,
      completed: g.completed,
    });
  }, []);

  const spawnPiece = useCallback(
    (g: TetrisGameState, type?: PieceType) => {
      refillQueue(g.queue, g.rng);
      const nextType = type ?? g.queue.shift()!;
      refillQueue(g.queue, g.rng);
      const shape = SHAPES[nextType].map((r) => r.slice());
      const x = Math.floor((cols - shape[0].length) / 2);
      const y = nextType === 'I' ? -1 : 0;
      g.cur = { type: nextType, shape, x, y };
      if (collides(g.board, shape, x, y)) {
        g.gameOver = true;
        syncHud(g);
        if (!disabledRef.current) {
          onFinishRef.current({ score: submitValue(g.score, g.lines), lines: g.lines });
        }
      }
    },
    [collides, cols, refillQueue, submitValue, syncHud],
  );

  const lockPiece = useCallback(
    (g: TetrisGameState) => {
      const { shape, x, y, type } = g.cur;
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c] && y + r >= 0 && y + r < rows) {
            g.board[y + r][x + c] = type;
          }
        }
      }

      // Ghi nhận các hàng đầy trước khi xóa để sinh hiệu ứng nổ hạt đúng màu
      const clearedRows: Array<{ row: number; colors: string[] }> = [];
      for (let r = 0; r < rows; r++) {
        if (g.board[r].every((cell) => cell !== null)) {
          clearedRows.push({
            row: r,
            colors: g.board[r].map((cell) => (cell ? COLORS[cell] : '#ffffff')),
          });
        }
      }

      let cleared = 0;
      for (let r = rows - 1; r >= 0; r--) {
        if (g.board[r].every((cell) => cell !== null)) {
          g.board.splice(r, 1);
          g.board.unshift(Array(cols).fill(null));
          cleared++;
          r++;
        }
      }

      if (cleared > 0) {
        g.combo += 1;
        const linePts = [0, 100, 300, 500, 800][cleared] ?? 800;
        const level = 1 + Math.floor(g.lines / 10);
        g.score += linePts * level;
        g.lines += cleared;

        for (const cr of clearedRows) {
          g.vfx.lineFlashes.push({ row: cr.row, life: 0.2, maxLife: 0.2 });
          for (let c = 0; c < cols; c++) {
            const cx = (c + 0.5) * CELL_SIZE;
            const cy = (cr.row + 0.5) * CELL_SIZE;
            const col = cr.colors[c] ?? '#ffffff';
            for (let k = 0; k < 2; k++) {
              const vx = (Math.random() - 0.5) * 210;
              const vy = -60 - Math.random() * 140;
              spawnTetrisParticle(g.vfx, cx, cy, vx, vy, 4 + Math.random() * 2.5, col, 0.48);
            }
          }
        }

        if (cleared >= 2) {
          g.vfx.shakeTrauma = Math.min(1, cleared >= 4 ? 0.95 : 0.45 + cleared * 0.12);
        }
        const label = getTetrisClearText(cleared, g.combo);
        if (label) {
          g.vfx.callout = {
            text: label,
            life: 0.85,
            maxLife: 0.85,
            color: cleared >= 4 ? '#facc15' : cleared >= 2 ? '#22d3ee' : '#34d399',
          };
        }
      } else {
        g.combo = 0;
      }

      const progressDenom = targetLines ?? 40;
      const prog = Math.min(1, g.lines / progressDenom);
      onScoreRef.current(submitValue(g.score, g.lines), prog, { lines: g.lines });

      if (targetLines != null && g.lines >= targetLines && !g.completed) {
        g.completed = true;
        g.gameOver = true;
        syncHud(g);
        if (!disabledRef.current) {
          onFinishRef.current({ score: submitValue(g.score, g.lines), lines: g.lines });
        }
        return;
      }

      g.canHold = true;
      spawnPiece(g);
      syncHud(g);
    },
    [cols, rows, spawnPiece, submitValue, syncHud, targetLines],
  );

  useEffect(() => {
    const rng = createRng(seed);
    const queue: PieceType[] = [];
    refillQueue(queue, rng);
    const board = Array.from({ length: rows }, () => Array<PieceType | null>(cols).fill(null));
    const g: TetrisGameState = {
      board,
      queue,
      rng,
      cur: { type: 'T', shape: SHAPES.T, x: 3, y: 0 },
      hold: null,
      canHold: true,
      score: 0,
      lines: 0,
      combo: 0,
      gameOver: false,
      completed: false,
      lastDrop: performance.now(),
      vfx: createTetrisVfx(),
    };
    spawnPiece(g);
    gameRef.current = g;
    syncHud(g);
  }, [seed, rows, cols, refillQueue, spawnPiece, syncHud]);

  const act = useCallback(
    (action: TetrisAction) => {
      const g = gameRef.current;
      if (!g || g.gameOver || disabledRef.current) return;
      const { cur, board } = g;

      if (action === 'left') {
        if (!collides(board, cur.shape, cur.x - 1, cur.y)) cur.x--;
      } else if (action === 'right') {
        if (!collides(board, cur.shape, cur.x + 1, cur.y)) cur.x++;
      } else if (action === 'down') {
        if (!collides(board, cur.shape, cur.x, cur.y + 1)) {
          cur.y++;
          g.score += 1;
          g.lastDrop = performance.now();
        } else {
          lockPiece(g);
        }
      } else if (action === 'rotate') {
        const rotated = rotateMatrix(cur.shape, 1);
        for (const dx of [0, -1, 1, -2, 2]) {
          if (!collides(board, rotated, cur.x + dx, cur.y)) {
            cur.shape = rotated;
            cur.x += dx;
            break;
          }
        }
      } else if (action === 'drop') {
        const startY = cur.y;
        let dropped = 0;
        while (!collides(board, cur.shape, cur.x, cur.y + 1)) {
          cur.y++;
          dropped++;
        }
        if (dropped > 0) {
          g.vfx.dropTrails.push({
            x: cur.x,
            fromY: startY,
            toY: cur.y,
            shape: cur.shape.map((r) => r.slice()),
            color: COLORS[cur.type],
            life: 0.18,
            maxLife: 0.18,
          });
        }
        g.score += dropped * 2;
        lockPiece(g);
      } else if (action === 'hold' && g.canHold) {
        const prevHold = g.hold;
        g.hold = cur.type;
        g.canHold = false;
        spawnPiece(g, prevHold ?? undefined);
      }

      syncHud(g);
    },
    [collides, lockPiece, spawnPiece, syncHud],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabledRef.current) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowLeft') act('left');
      else if (e.code === 'ArrowRight') act('right');
      else if (e.code === 'ArrowDown') act('down');
      else if (e.code === 'ArrowUp' || e.code === 'KeyX') act('rotate');
      else if (e.code === 'Space') act('drop');
      else if (e.code === 'KeyC' || e.code === 'ShiftLeft') act('hold');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [act]);

  useEffect(() => {
    let raf = 0;
    let prevTime = performance.now();
    const render = (now: number) => {
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      const g = gameRef.current;
      const canvas = canvasRef.current;
      if (g && canvas) {
        stepTetrisVfx(g.vfx, dt);

        if (!g.gameOver && !disabledRef.current) {
          const level = 1 + Math.floor(g.lines / 10);
          const interval = Math.max(110, 720 - (level - 1) * 65);
          if (now - g.lastDrop >= interval) {
            g.lastDrop = now;
            if (!collides(g.board, g.cur.shape, g.cur.x, g.cur.y + 1)) {
              g.cur.y++;
            } else {
              lockPiece(g);
            }
          }
        }

        const ctx = canvas.getContext('2d');
        if (ctx) drawTetrisFrame(ctx, g, collides, cols, rows, CELL_SIZE);
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [cols, rows, collides, lockPiece]);

  return { hud, act, canvasRef, submitValue };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCw, Send, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';

interface TetrisConfig {
  seed: number;
  cols: number;
  rows: number;
  targetLines?: number | null;
}

interface Props {
  config: TetrisConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number, extra?: { lines?: number }) => void;
  onFinish: (payload: { score: number; lines: number }) => void;
}

type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
const PIECES: PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

const SHAPES: Record<PieceType, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

const COLORS: Record<PieceType, string> = {
  I: '#22d3ee',
  O: '#facc15',
  T: '#c084fc',
  S: '#4ade80',
  Z: '#fb7185',
  J: '#60a5fa',
  L: '#fb923c',
};

function rotateMatrix(mat: number[][], dir = 1): number[][] {
  const N = mat.length;
  const out = Array.from({ length: N }, () => Array(N).fill(0));
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (dir > 0) out[c][N - 1 - r] = mat[r][c];
      else out[N - 1 - c][r] = mat[r][c];
    }
  }
  return out;
}

function MiniPiece({ type }: { type: PieceType | null }) {
  if (!type) return <div className="h-12 flex items-center justify-center text-xs text-slate-600">—</div>;
  const mat = SHAPES[type];
  const color = COLORS[type];
  return (
    <div className="flex flex-col items-center justify-center min-h-[48px]">
      {mat.map((row, r) => (
        <div key={r} className="flex">
          {row.map((cell, c) => (
            <div
              key={c}
              className="w-3.5 h-3.5 rounded-[2px] m-[1px]"
              style={{
                backgroundColor: cell ? color : 'transparent',
                boxShadow: cell ? 'inset 0 0 4px rgba(255,255,255,0.4)' : 'none',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function TetrisGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, cols = 10, rows = 20, targetLines = null } = config;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [hud, setHud] = useState({
    score: 0,
    lines: 0,
    level: 1,
    hold: null as PieceType | null,
    next: [] as PieceType[],
    gameOver: false,
    completed: false,
  });

  const gameRef = useRef<{
    board: (PieceType | null)[][];
    queue: PieceType[];
    rng: ReturnType<typeof createRng>;
    cur: { type: PieceType; shape: number[][]; x: number; y: number };
    hold: PieceType | null;
    canHold: boolean;
    score: number;
    lines: number;
    gameOver: boolean;
    completed: boolean;
    lastDrop: number;
  } | null>(null);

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

  const refillQueue = useCallback((queue: PieceType[], rng: ReturnType<typeof createRng>) => {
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

  const spawnPiece = useCallback(
    (g: NonNullable<typeof gameRef.current>, type?: PieceType) => {
      refillQueue(g.queue, g.rng);
      const nextType = type ?? g.queue.shift()!;
      refillQueue(g.queue, g.rng);
      const shape = SHAPES[nextType].map((r) => r.slice());
      const x = Math.floor((cols - shape[0].length) / 2);
      const y = nextType === 'I' ? -1 : 0;
      g.cur = { type: nextType, shape, x, y };
      if (collides(g.board, shape, x, y)) {
        g.gameOver = true;
        setHud({
          score: g.score,
          lines: g.lines,
          level: 1 + Math.floor(g.lines / 10),
          hold: g.hold,
          next: g.queue.slice(0, 3),
          gameOver: true,
          completed: g.completed,
        });
        if (!disabledRef.current) {
          onFinishRef.current({ score: submitValue(g.score, g.lines), lines: g.lines });
        }
      }
    },
    [collides, cols, refillQueue, submitValue],
  );

  const lockPiece = useCallback(
    (g: NonNullable<typeof gameRef.current>) => {
      const { shape, x, y, type } = g.cur;
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c] && y + r >= 0 && y + r < rows) {
            g.board[y + r][x + c] = type;
          }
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
        const linePts = [0, 100, 300, 500, 800][cleared] ?? 800;
        const level = 1 + Math.floor(g.lines / 10);
        g.score += linePts * level;
        g.lines += cleared;
      }

      const progressDenom = targetLines ?? 40;
      const prog = Math.min(1, g.lines / progressDenom);
      onScoreRef.current(submitValue(g.score, g.lines), prog, { lines: g.lines });

      if (targetLines != null && g.lines >= targetLines && !g.completed) {
        g.completed = true;
        g.gameOver = true;
        setHud({
          score: g.score,
          lines: g.lines,
          level: 1 + Math.floor(g.lines / 10),
          hold: g.hold,
          next: g.queue.slice(0, 3),
          gameOver: true,
          completed: true,
        });
        if (!disabledRef.current) {
          onFinishRef.current({ score: submitValue(g.score, g.lines), lines: g.lines });
        }
        return;
      }

      g.canHold = true;
      spawnPiece(g);
      setHud({
        score: g.score,
        lines: g.lines,
        level: 1 + Math.floor(g.lines / 10),
        hold: g.hold,
        next: g.queue.slice(0, 3),
        gameOver: g.gameOver,
        completed: g.completed,
      });
    },
    [cols, rows, spawnPiece, submitValue, targetLines],
  );

  useEffect(() => {
    const rng = createRng(seed);
    const queue: PieceType[] = [];
    refillQueue(queue, rng);
    const board = Array.from({ length: rows }, () => Array<PieceType | null>(cols).fill(null));
    const g: NonNullable<typeof gameRef.current> = {
      board,
      queue,
      rng,
      cur: { type: 'T', shape: SHAPES.T, x: 3, y: 0 },
      hold: null,
      canHold: true,
      score: 0,
      lines: 0,
      gameOver: false,
      completed: false,
      lastDrop: performance.now(),
    };
    spawnPiece(g);
    gameRef.current = g;
    setHud({
      score: 0,
      lines: 0,
      level: 1,
      hold: null,
      next: g.queue.slice(0, 3),
      gameOver: false,
      completed: false,
    });
  }, [seed, rows, cols, refillQueue, spawnPiece]);

  const act = useCallback(
    (action: 'left' | 'right' | 'down' | 'rotate' | 'drop' | 'hold') => {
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
        let dropped = 0;
        while (!collides(board, cur.shape, cur.x, cur.y + 1)) {
          cur.y++;
          dropped++;
        }
        g.score += dropped * 2;
        lockPiece(g);
      } else if (action === 'hold' && g.canHold) {
        const prevHold = g.hold;
        g.hold = cur.type;
        g.canHold = false;
        spawnPiece(g, prevHold ?? undefined);
      }

      setHud({
        score: g.score,
        lines: g.lines,
        level: 1 + Math.floor(g.lines / 10),
        hold: g.hold,
        next: g.queue.slice(0, 3),
        gameOver: g.gameOver,
        completed: g.completed,
      });
    },
    [collides, lockPiece, spawnPiece],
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
    const cellSize = 26;
    const render = (now: number) => {
      const g = gameRef.current;
      const canvas = canvasRef.current;
      if (g && canvas) {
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
        if (ctx) {
          ctx.fillStyle = '#060a13';
          ctx.fillRect(0, 0, cols * cellSize, rows * cellSize);

          ctx.strokeStyle = 'rgba(255,255,255,0.04)';
          ctx.lineWidth = 1;
          for (let x = 0; x <= cols; x++) {
            ctx.beginPath();
            ctx.moveTo(x * cellSize, 0);
            ctx.lineTo(x * cellSize, rows * cellSize);
            ctx.stroke();
          }
          for (let y = 0; y <= rows; y++) {
            ctx.beginPath();
            ctx.moveTo(0, y * cellSize);
            ctx.lineTo(cols * cellSize, y * cellSize);
            ctx.stroke();
          }

          const drawBlock = (bx: number, by: number, color: string, alpha = 1) => {
            if (by < 0) return;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
            ctx.fillRect(bx * cellSize + 1, by * cellSize + 1, cellSize - 2, cellSize - 2);
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(bx * cellSize + 1, by * cellSize + 1, cellSize - 2, 4);
            ctx.globalAlpha = 1;
          };

          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const t = g.board[r][c];
              if (t) drawBlock(c, r, COLORS[t]);
            }
          }

          if (!g.gameOver) {
            let gy = g.cur.y;
            while (!collides(g.board, g.cur.shape, g.cur.x, gy + 1)) gy++;
            for (let r = 0; r < g.cur.shape.length; r++) {
              for (let c = 0; c < g.cur.shape[r].length; c++) {
                if (g.cur.shape[r][c]) {
                  drawBlock(g.cur.x + c, gy + r, COLORS[g.cur.type], 0.2);
                }
              }
            }
            for (let r = 0; r < g.cur.shape.length; r++) {
              for (let c = 0; c < g.cur.shape[r].length; c++) {
                if (g.cur.shape[r][c]) {
                  drawBlock(g.cur.x + c, g.cur.y + r, COLORS[g.cur.type], 1);
                }
              }
            }
          }
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [cols, rows, collides, lockPiece]);

  const touchStartRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const pct = targetLines != null ? Math.min(100, Math.round((hud.lines / targetLines) * 100)) : null;

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-5 select-none">
      {targetLines != null && (
        <div className="w-full max-w-[460px] rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300">
              Mục tiêu: <strong className="font-mono text-cyan-300">{hud.lines}/{targetLines}</strong> lines
            </span>
            <span className="font-mono font-bold text-emerald-300">{pct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-200 rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Mobile compact HUD row (Hold + Stats + Next) */}
      <div className="sm:hidden w-full max-w-[360px] grid grid-cols-3 gap-2 text-center">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            act('hold');
          }}
          className="rounded-xl bg-slate-900/90 border border-slate-800 p-1.5 flex flex-col items-center justify-center touch-manipulation active:bg-slate-800"
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold">Giữ</span>
          <div className="scale-75 -my-1.5">
            <MiniPiece type={hud.hold} />
          </div>
        </button>
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-1.5 flex flex-col justify-center">
          <div className="text-[10px] text-slate-400 uppercase">Lines · Cấp {hud.level}</div>
          <div className="font-mono text-base font-extrabold text-cyan-300">
            {hud.lines}
            {targetLines != null ? `/${targetLines}` : ''}
          </div>
        </div>
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-1.5 flex flex-col items-center justify-center">
          <span className="text-[10px] text-slate-400 uppercase font-bold">Tiếp</span>
          <div className="scale-75 -my-1.5">
            <MiniPiece type={hud.next[0] ?? null} />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
        {/* Desktop Left Side: Hold & Stats */}
        <div className="hidden sm:flex flex-col gap-3 w-32">
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-center flex-1 sm:flex-none">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">Giữ (C)</div>
            <MiniPiece type={hud.hold} />
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-2 flex-1 sm:flex-none text-center">
            <div>
              <div className="text-[10px] uppercase text-slate-400">Số Line</div>
              <div className="font-mono text-lg font-extrabold text-cyan-300">
                {hud.lines}
                {targetLines != null ? `/${targetLines}` : ''}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1 text-xs">
              <div>
                <div className="text-[10px] text-slate-400">Điểm</div>
                <div className="font-mono font-bold text-white">{hud.score}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Cấp</div>
                <div className="font-mono font-bold text-amber-300">{hud.level}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Center Board (ho tro vuot & cham tren mobile) */}
        <div
          className="relative rounded-2xl overflow-hidden border-2 border-slate-700/90 shadow-2xl bg-[#060a13] touch-none"
          onTouchStart={(e) => {
            if (disabled || hud.gameOver) return;
            const t = e.touches[0];
            touchStartRef.current = { x: t.clientX, y: t.clientY, moved: false };
          }}
          onTouchMove={(e) => {
            const st = touchStartRef.current;
            if (!st || disabled || hud.gameOver) return;
            const t = e.touches[0];
            const dx = t.clientX - st.x;
            const dy = t.clientY - st.y;
            if (Math.abs(dx) > 26) {
              act(dx > 0 ? 'right' : 'left');
              st.x = t.clientX;
              st.moved = true;
            } else if (dy > 28) {
              act('down');
              st.y = t.clientY;
              st.moved = true;
            }
          }}
          onTouchEnd={() => {
            const st = touchStartRef.current;
            if (st && !st.moved && !disabled && !hud.gameOver) {
              act('rotate');
            }
            touchStartRef.current = null;
          }}
        >
          <canvas
            ref={canvasRef}
            width={cols * 26}
            height={rows * 26}
            className="block max-h-[50vh] sm:max-h-none w-auto h-auto"
          />
          {hud.gameOver && (
            <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center p-4 text-center">
              {hud.completed ? (
                <>
                  <Sparkles className="w-8 h-8 text-emerald-400 mb-2" />
                  <div className="text-lg font-extrabold text-emerald-300">HOÀN THÀNH!</div>
                  <div className="text-xs text-slate-300 mt-1">Đạt đủ {hud.lines} lines</div>
                </>
              ) : (
                <>
                  <div className="text-xl font-extrabold text-rose-400">GAME OVER</div>
                  <div className="text-xs text-slate-300 mt-1">Đã xóa: {hud.lines} lines</div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Next Queue */}
        <div className="hidden sm:flex flex-col gap-3 w-32">
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-center space-y-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Tiếp theo</div>
            {hud.next.map((t, i) => (
              <MiniPiece key={i} type={t} />
            ))}
          </div>
          <button
            type="button"
            disabled={disabled || hud.gameOver}
            onClick={() => onFinish({ score: submitValue(hud.score, hud.lines), lines: hud.lines })}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" /> Nộp sớm
          </button>
        </div>
      </div>

      {/* Mobile Two-Thumb Arcade Controls */}
      <div className="sm:hidden w-full max-w-[360px] flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('left');
            }}
            className="w-12 h-12 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
            aria-label="Trái"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('down');
            }}
            className="w-12 h-12 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
            aria-label="Xuống"
          >
            <ArrowDown className="w-6 h-6" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('right');
            }}
            className="w-12 h-12 rounded-2xl bg-slate-800 active:bg-slate-700 border border-slate-700 text-white flex items-center justify-center touch-manipulation"
            aria-label="Phải"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('rotate');
            }}
            className="w-13 h-12 rounded-2xl bg-indigo-600 active:bg-indigo-500 text-white flex items-center justify-center touch-manipulation"
            aria-label="Xoay"
          >
            <RotateCw className="w-6 h-6" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              act('drop');
            }}
            className="px-4 h-12 rounded-2xl bg-cyan-600 active:bg-cyan-500 text-xs font-extrabold text-white flex items-center gap-1 touch-manipulation"
          >
            <ArrowUp className="w-4 h-4 rotate-180" /> Thả
          </button>
        </div>
      </div>
      <div className="hidden sm:block text-[11px] text-slate-500">
        Điều khiển: ← → Di chuyển · ↑ / X Xoay · ↓ Rơi nhanh · Space Thả cứng · C Giữ gạch
      </div>
    </div>
  );
}

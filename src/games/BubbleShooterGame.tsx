import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, Target } from 'lucide-react';
import { createRng, type SeededRng } from '../shared/rng';

interface BubbleShooterConfig {
  seed: number;
  colors: number;
  initialRows: number;
  targetScore?: number | null;
}

interface Props {
  config: BubbleShooterConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

const W = 360;
const H = 520;
const R = 20;
const ROW_H = R * Math.sqrt(3);
const COLS_EVEN = 9;
const COLS_ODD = 8;
const CANNON_X = W / 2;
const CANNON_Y = H - 38;
const DANGER_Y = CANNON_Y - 58;

const BUBBLE_PALETTE = [
  { mid: '#ef4444', light: '#fca5a5', dark: '#7f1d1d', glow: 'rgba(239,68,68,0.55)' },
  { mid: '#3b82f6', light: '#93c5fd', dark: '#1e3a8a', glow: 'rgba(59,130,246,0.55)' },
  { mid: '#22c55e', light: '#86efac', dark: '#14532d', glow: 'rgba(34,197,94,0.55)' },
  { mid: '#eab308', light: '#fef08a', dark: '#713f12', glow: 'rgba(234,179,8,0.55)' },
  { mid: '#a855f7', light: '#d8b4fe', dark: '#581c87', glow: 'rgba(168,85,247,0.55)' },
  { mid: '#06b6d4', light: '#67e8f9', dark: '#164e63', glow: 'rgba(6,182,212,0.55)' },
  { mid: '#f97316', light: '#fdba74', dark: '#7c2d12', glow: 'rgba(249,115,22,0.55)' },
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
}

interface FallingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
}

function rowCols(r: number, parity: number): number {
  return (r + parity) % 2 === 0 ? COLS_EVEN : COLS_ODD;
}

function cellCenter(r: number, c: number, parity: number): { x: number; y: number } {
  const isOdd = (r + parity) % 2 === 1;
  return {
    x: R + c * (R * 2) + (isOdd ? R : 0),
    y: R + r * ROW_H + 6,
  };
}

function getHexNeighbors(r: number, c: number, parity: number, totalRows: number): Array<[number, number]> {
  const isOdd = (r + parity) % 2 === 1;
  const offsets: Array<[number, number]> = isOdd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];

  const out: Array<[number, number]> = [];
  for (const [dr, dc] of offsets) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= totalRows) continue;
    const maxC = rowCols(nr, parity);
    if (nc >= 0 && nc < maxC) out.push([nr, nc]);
  }
  return out;
}

function drawBubble(ctx: CanvasRenderingContext2D, x: number, y: number, colorId: number, radius = R - 1.2) {
  const pal = BUBBLE_PALETTE[(colorId - 1) % BUBBLE_PALETTE.length];
  const grad = ctx.createRadialGradient(
    x - radius * 0.32,
    y - radius * 0.32,
    radius * 0.1,
    x,
    y,
    radius,
  );
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.24, pal.light);
  grad.addColorStop(0.68, pal.mid);
  grad.addColorStop(1, pal.dark);

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Glossy rim highlight
  ctx.beginPath();
  ctx.arc(x - radius * 0.3, y - radius * 0.34, radius * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fill();
  ctx.restore();
}

export function BubbleShooterGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, colors = 5, initialRows = 5, targetScore = null } = config;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [nextColor, setNextColor] = useState(1);
  const [shotsLeftToDrop, setShotsLeftToDrop] = useState(6);
  const [gameOver, setGameOver] = useState<'won' | 'lost' | null>(null);
  const [scorePop, setScorePop] = useState<string | null>(null);

  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const stateRef = useRef<{
    rng: SeededRng;
    grid: number[][];
    parity: number;
    angle: number;
    curColor: number;
    nextColor: number;
    bullet: Bullet | null;
    particles: Particle[];
    falling: FallingBubble[];
    shotsWithoutPop: number;
    score: number;
    ended: 'won' | 'lost' | null;
  } | null>(null);

  const pickActiveColor = useCallback(
    (grid: number[][], rng: SeededRng): number => {
      const present = new Set<number>();
      for (const row of grid) {
        for (const c of row) if (c > 0) present.add(c);
      }
      if (present.size > 0) {
        const arr = Array.from(present);
        return rng.pick(arr);
      }
      return rng.int(1, colors + 1);
    },
    [colors],
  );

  // Initialize deterministic level from seed
  useEffect(() => {
    const rng = createRng(seed);
    const maxRows = 13;
    const grid: number[][] = Array.from({ length: maxRows }, (_, r) =>
      Array(rowCols(r, 0)).fill(0),
    );
    for (let r = 0; r < initialRows; r++) {
      const cols = rowCols(r, 0);
      for (let c = 0; c < cols; c++) {
        grid[r][c] = rng.int(1, colors + 1);
      }
    }
    const cur = pickActiveColor(grid, rng);
    const nxt = pickActiveColor(grid, rng);
    stateRef.current = {
      rng,
      grid,
      parity: 0,
      angle: -Math.PI / 2,
      curColor: cur,
      nextColor: nxt,
      bullet: null,
      particles: [],
      falling: [],
      shotsWithoutPop: 0,
      score: 0,
      ended: null,
    };
    setScore(0);
    setNextColor(nxt);
    setShotsLeftToDrop(6);
    setGameOver(null);
    setScorePop(null);
    onScoreRef.current(0, 0);
  }, [seed, colors, initialRows, pickActiveColor]);

  const updateAimFromClient = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const st = stateRef.current;
    if (!canvas || !st || st.ended) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * W;
    const py = ((clientY - rect.top) / rect.height) * H;
    let ang = Math.atan2(py - CANNON_Y, px - CANNON_X);
    // Clamp upward cone [-165deg .. -15deg]
    const minAng = -Math.PI + 0.24;
    const maxAng = -0.24;
    if (ang > 0) {
      ang = px < CANNON_X ? minAng : maxAng;
    } else {
      ang = Math.max(minAng, Math.min(maxAng, ang));
    }
    st.angle = ang;
  }, []);

  const fireBullet = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended || st.bullet || disabledRef.current) return;
    const speed = 15;
    st.bullet = {
      x: CANNON_X + Math.cos(st.angle) * 28,
      y: CANNON_Y + Math.sin(st.angle) * 28,
      vx: Math.cos(st.angle) * speed,
      vy: Math.sin(st.angle) * speed,
      color: st.curColor,
    };
  }, []);

  // Game loop (RAF)
  useEffect(() => {
    let rafId = 0;

    const addPoints = (pts: number) => {
      const st = stateRef.current;
      if (!st || pts <= 0) return;
      st.score += pts;
      setScore(st.score);
      setScorePop(`+${pts}`);
      window.setTimeout(() => setScorePop(null), 850);

      const denom = targetScore ?? 2000;
      onScoreRef.current(st.score, Math.min(1, st.score / denom));
      if (targetScore != null && st.score >= targetScore && !disabledRef.current && !st.ended) {
        st.ended = 'won';
        setGameOver('won');
        onFinishRef.current({ score: st.score });
      }
    };

    const snapBullet = (bx: number, by: number, color: number) => {
      const st = stateRef.current;
      if (!st) return;

      // Find nearest empty hex cell
      let bestR = 0;
      let bestC = 0;
      let bestDist = Infinity;
      for (let r = 0; r < st.grid.length; r++) {
        const cols = rowCols(r, st.parity);
        for (let c = 0; c < cols; c++) {
          if (st.grid[r][c] !== 0) continue;
          const pos = cellCenter(r, c, st.parity);
          const d = Math.hypot(bx - pos.x, by - pos.y);
          if (d < bestDist) {
            bestDist = d;
            bestR = r;
            bestC = c;
          }
        }
      }

      st.grid[bestR][bestC] = color;
      st.bullet = null;

      // BFS match same-color cluster
      const vis = new Set<string>([`${bestR},${bestC}`]);
      const cluster: Array<[number, number]> = [[bestR, bestC]];
      let qHead = 0;
      while (qHead < cluster.length) {
        const [cr, cc] = cluster[qHead++];
        for (const [nr, nc] of getHexNeighbors(cr, cc, st.parity, st.grid.length)) {
          const key = `${nr},${nc}`;
          if (!vis.has(key) && st.grid[nr][nc] === color) {
            vis.add(key);
            cluster.push([nr, nc]);
          }
        }
      }

      let gained = 0;
      if (cluster.length >= 3) {
        const pal = BUBBLE_PALETTE[(color - 1) % BUBBLE_PALETTE.length];
        for (const [mr, mc] of cluster) {
          st.grid[mr][mc] = 0;
          const p = cellCenter(mr, mc, st.parity);
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI * 2 * i) / 6 + st.rng.next() * 0.5;
            st.particles.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(a) * (1.8 + st.rng.next() * 2.4),
              vy: Math.sin(a) * (1.8 + st.rng.next() * 2.4),
              radius: 3.5 + st.rng.next() * 2.5,
              color: pal.light,
              alpha: 1,
            });
          }
        }
        gained += cluster.length * 15 + Math.max(0, cluster.length - 3) * 10;

        // Drop unanchored bubbles (not reachable from row 0)
        const anchored = new Set<string>();
        const aq: Array<[number, number]> = [];
        for (let c = 0; c < rowCols(0, st.parity); c++) {
          if (st.grid[0][c] > 0) {
            anchored.add(`0,${c}`);
            aq.push([0, c]);
          }
        }
        let aHead = 0;
        while (aHead < aq.length) {
          const [ar, ac] = aq[aHead++];
          for (const [nr, nc] of getHexNeighbors(ar, ac, st.parity, st.grid.length)) {
            const k = `${nr},${nc}`;
            if (!anchored.has(k) && st.grid[nr][nc] > 0) {
              anchored.add(k);
              aq.push([nr, nc]);
            }
          }
        }

        let dropped = 0;
        for (let r = 1; r < st.grid.length; r++) {
          for (let c = 0; c < st.grid[r].length; c++) {
            if (st.grid[r][c] > 0 && !anchored.has(`${r},${c}`)) {
              const pos = cellCenter(r, c, st.parity);
              st.falling.push({
                x: pos.x,
                y: pos.y,
                vx: (st.rng.next() - 0.5) * 2.2,
                vy: -1.5,
                color: st.grid[r][c],
              });
              st.grid[r][c] = 0;
              dropped++;
            }
          }
        }
        if (dropped > 0) gained += dropped * 25;
        st.shotsWithoutPop = 0;
      } else {
        st.shotsWithoutPop++;
        if (st.shotsWithoutPop >= 6) {
          st.shotsWithoutPop = 0;
          // Push 1 new seeded row from ceiling
          const newParity = st.parity ^ 1;
          const newRow = Array.from({ length: rowCols(0, newParity) }, () =>
            st.rng.int(1, colors + 1),
          );
          st.grid.pop();
          st.grid.unshift(newRow);
          st.parity = newParity;
        }
      }

      // Bonus if board completely cleared
      const anyLeft = st.grid.some((row) => row.some((v) => v > 0));
      if (!anyLeft) {
        gained += 300;
        for (let r = 0; r < Math.min(4, initialRows); r++) {
          for (let c = 0; c < st.grid[r].length; c++) {
            st.grid[r][c] = st.rng.int(1, colors + 1);
          }
        }
      }

      setShotsLeftToDrop(6 - st.shotsWithoutPop);
      if (gained > 0) addPoints(gained);

      // Advance cannon queue
      st.curColor = st.nextColor;
      st.nextColor = pickActiveColor(st.grid, st.rng);
      setNextColor(st.nextColor);

      // Check overflow danger line
      for (let r = 0; r < st.grid.length; r++) {
        for (let c = 0; c < st.grid[r].length; c++) {
          if (st.grid[r][c] > 0) {
            const p = cellCenter(r, c, st.parity);
            if (p.y + R >= DANGER_Y && !st.ended) {
              st.ended = 'lost';
              setGameOver('lost');
              if (!disabledRef.current) {
                onFinishRef.current({ score: st.score });
              }
              return;
            }
          }
        }
      }
    };

    const tick = () => {
      const canvas = canvasRef.current;
      const st = stateRef.current;
      if (canvas && st) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Physics update for moving bullet
          if (st.bullet && !st.ended) {
            const subSteps = 3;
            for (let s = 0; s < subSteps; s++) {
              if (!st.bullet) break;
              st.bullet.x += st.bullet.vx / subSteps;
              st.bullet.y += st.bullet.vy / subSteps;

              if (st.bullet.x <= R) {
                st.bullet.x = R;
                st.bullet.vx = Math.abs(st.bullet.vx);
              } else if (st.bullet.x >= W - R) {
                st.bullet.x = W - R;
                st.bullet.vx = -Math.abs(st.bullet.vx);
              }

              if (st.bullet.y <= R + 6) {
                snapBullet(st.bullet.x, R + 6, st.bullet.color);
                break;
              }

              let hit = false;
              for (let r = 0; r < st.grid.length && !hit; r++) {
                for (let c = 0; c < st.grid[r].length; c++) {
                  if (st.grid[r][c] > 0) {
                    const pos = cellCenter(r, c, st.parity);
                    if (Math.hypot(st.bullet.x - pos.x, st.bullet.y - pos.y) <= R * 1.84) {
                      hit = true;
                      break;
                    }
                  }
                }
              }
              if (hit && st.bullet) {
                snapBullet(st.bullet.x, st.bullet.y, st.bullet.color);
                break;
              }
            }
          }

          // Update particles & falling detached bubbles
          for (let i = st.particles.length - 1; i >= 0; i--) {
            const pt = st.particles[i];
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.alpha -= 0.04;
            if (pt.alpha <= 0) st.particles.splice(i, 1);
          }
          for (let i = st.falling.length - 1; i >= 0; i--) {
            const fb = st.falling[i];
            fb.x += fb.vx;
            fb.y += fb.vy;
            fb.vy += 0.42;
            if (fb.y > H + R) st.falling.splice(i, 1);
          }

          // Render Cosmic Arena
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#070d1f');
          bg.addColorStop(1, '#0f172a');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          // Subtle star dots
          ctx.fillStyle = 'rgba(148,163,184,0.22)';
          for (let sx = 24; sx < W; sx += 56) {
            for (let sy = 26; sy < DANGER_Y; sy += 64) {
              ctx.fillRect(sx + ((sy * 7) % 19), sy, 2, 2);
            }
          }

          // Danger line
          ctx.save();
          ctx.setLineDash([7, 7]);
          ctx.strokeStyle = 'rgba(244,63,94,0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(10, DANGER_Y);
          ctx.lineTo(W - 10, DANGER_Y);
          ctx.stroke();
          ctx.restore();

          // Grid bubbles
          for (let r = 0; r < st.grid.length; r++) {
            for (let c = 0; c < st.grid[r].length; c++) {
              const color = st.grid[r][c];
              if (color > 0) {
                const pos = cellCenter(r, c, st.parity);
                drawBubble(ctx, pos.x, pos.y, color);
              }
            }
          }

          // Aim laser with 1 bounce reflection preview
          if (!st.bullet && !st.ended) {
            ctx.save();
            const pal = BUBBLE_PALETTE[(st.curColor - 1) % BUBBLE_PALETTE.length];
            ctx.strokeStyle = pal.light;
            ctx.globalAlpha = 0.7;
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 8]);
            ctx.beginPath();
            let lx = CANNON_X;
            let ly = CANNON_Y;
            let dx = Math.cos(st.angle);
            let dy = Math.sin(st.angle);
            ctx.moveTo(lx, ly);

            for (let step = 0; step < 32; step++) {
              lx += dx * 12;
              ly += dy * 12;
              if (lx <= R) {
                lx = R;
                dx = Math.abs(dx);
                ctx.lineTo(lx, ly);
              } else if (lx >= W - R) {
                lx = W - R;
                dx = -Math.abs(dx);
                ctx.lineTo(lx, ly);
              }
              if (ly <= R + 6) break;
              let hitGrid = false;
              for (let r = 0; r < st.grid.length && !hitGrid; r++) {
                for (let c = 0; c < st.grid[r].length; c++) {
                  if (st.grid[r][c] > 0) {
                    const p = cellCenter(r, c, st.parity);
                    if (Math.hypot(lx - p.x, ly - p.y) <= R * 1.78) {
                      hitGrid = true;
                      break;
                    }
                  }
                }
              }
              if (hitGrid) break;
            }
            ctx.lineTo(lx, ly);
            ctx.stroke();
            ctx.restore();
          }

          // Cannon barrel
          ctx.save();
          ctx.translate(CANNON_X, CANNON_Y);
          ctx.rotate(st.angle + Math.PI / 2);
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-12, -36, 24, 34, 6);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Cannon base & current orb
          ctx.beginPath();
          ctx.arc(CANNON_X, CANNON_Y + 4, 24, 0, Math.PI * 2);
          ctx.fillStyle = '#1e293b';
          ctx.fill();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          if (!st.bullet && !st.ended) {
            drawBubble(ctx, CANNON_X, CANNON_Y, st.curColor, R - 2);
          }

          // Bullet in flight
          if (st.bullet) {
            drawBubble(ctx, st.bullet.x, st.bullet.y, st.bullet.color, R - 1.5);
          }

          // Falling detached orbs & pop particles
          for (const fb of st.falling) {
            drawBubble(ctx, fb.x, fb.y, fb.color, R - 2);
          }
          for (const pt of st.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.alpha);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [colors, initialRows, targetScore, pickActiveColor]);

  const pct = targetScore != null ? Math.min(100, Math.round((score / targetScore) * 100)) : null;
  const nextPal = BUBBLE_PALETTE[(nextColor - 1) % BUBBLE_PALETTE.length];

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-4 select-none">
      {/* HUD */}
      <div className="w-full max-w-[390px] flex items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 text-xs shadow-lg">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/30 flex items-center justify-center">
            <Target className="w-4 h-4 text-fuchsia-300" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              {targetScore != null ? `Mục tiêu (${pct}%)` : 'Điểm Bắn Bóng'}
            </div>
            <div className="font-mono text-lg font-extrabold text-cyan-300 leading-tight">
              {score}
              {targetScore != null && <span className="text-xs text-slate-500">/{targetScore}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="text-right">
            <div className="text-[10px] text-slate-400">Tụt hàng</div>
            <div className={`font-mono font-bold ${shotsLeftToDrop <= 2 ? 'text-amber-300' : 'text-slate-200'}`}>
              {shotsLeftToDrop} phát
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400">Kế tiếp:</span>
            <span
              className="w-5 h-5 rounded-full shadow-inner inline-block border border-white/40"
              style={{
                background: `radial-gradient(circle at 30% 26%, #ffffff, ${nextPal.light} 25%, ${nextPal.mid} 70%, ${nextPal.dark})`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Arena Canvas - fit neatly on mobile portrait screens without clipping */}
      <div className="relative w-auto max-w-[min(94vw,390px)] max-h-[66dvh] aspect-[360/520] mx-auto rounded-3xl overflow-hidden border-2 border-slate-700/80 shadow-[0_24px_60px_rgba(0,0,0,0.7)] bg-[#070d1f] flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={(e) => {
            e.preventDefault();
            updateAimFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'mouse') {
              updateAimFromClient(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            updateAimFromClient(e.clientX, e.clientY);
            fireBullet();
          }}
          className="w-full h-full block touch-none cursor-crosshair"
        />

        {scorePop && (
          <div className="absolute top-4 left-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-fuchsia-400 text-slate-950 font-mono font-extrabold text-sm shadow-lg pointer-events-none animate-float-badge">
            {scorePop}
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
            {gameOver === 'won' ? (
              <>
                <Sparkles className="w-10 h-10 text-emerald-400 mb-2" />
                <div className="text-xl font-extrabold text-emerald-300">CHIẾN THẮNG!</div>
                <div className="text-xs text-slate-300 mt-1">Đạt {score} điểm</div>
              </>
            ) : (
              <>
                <div className="text-xl font-extrabold text-rose-400">TRÀN VẠCH ĐỎ!</div>
                <div className="text-xs text-slate-300 mt-1">Điểm của bạn: {score}</div>
              </>
            )}
          </div>
        )}
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Chạm hoặc kéo trên bảng để ngắm tia laser (có bật tường), nhả tay để bắn bóng! Nổ cụm 3+ bóng cùng màu và rớt bóng treo để ăn combo.
      </p>
    </div>
  );
}

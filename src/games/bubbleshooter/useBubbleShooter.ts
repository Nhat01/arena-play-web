import { useCallback, useEffect, useRef, useState } from 'react';
import { createRng, type SeededRng } from '../../shared/rng';
import {
  BUBBLE_PALETTE,
  CANNON_X,
  CANNON_Y,
  H,
  R,
  W,
  cellCenter,
  rowCols,
} from './board';
import { drawArena } from './draw';
import { snapBullet } from './resolve';
import type { BubbleGameState, BubbleShooterGameProps } from './types';

/** Toàn bộ trạng thái và vòng lặp vật lý của trò bắn bóng. */
export function useBubbleShooter({ config, disabled, onScoreChange, onFinish }: BubbleShooterGameProps) {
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

  const stateRef = useRef<BubbleGameState | null>(null);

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

  // Khởi tạo màn chơi xác định từ seed
  useEffect(() => {
    const rng = createRng(seed);
    const maxRows = 13;
    const grid: number[][] = Array.from({ length: maxRows }, (_, r) => Array(rowCols(r, 0)).fill(0));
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
    // Giới hạn nón ngắm hướng lên [-165deg .. -15deg]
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

  // Vòng lặp game (RAF)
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

    const handleSnap = (bx: number, by: number, color: number) => {
      const st = stateRef.current;
      if (!st) return;
      snapBullet(st, bx, by, color, {
        colors,
        initialRows,
        pickActiveColor,
        addPoints,
        onShotsChange: setShotsLeftToDrop,
        onNextColorChange: setNextColor,
        onLost: () => {
          st.ended = 'lost';
          setGameOver('lost');
          if (!disabledRef.current) {
            onFinishRef.current({ score: st.score });
          }
        },
      });
    };

    const tick = () => {
      const canvas = canvasRef.current;
      const st = stateRef.current;
      if (canvas && st) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Cập nhật vật lý cho bóng đang bay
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
                handleSnap(st.bullet.x, R + 6, st.bullet.color);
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
                handleSnap(st.bullet.x, st.bullet.y, st.bullet.color);
                break;
              }
            }
          }

          // Cập nhật hạt & bóng rơi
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

          drawArena(ctx, st);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [colors, initialRows, targetScore, pickActiveColor]);

  const pct = targetScore != null ? Math.min(100, Math.round((score / targetScore) * 100)) : null;
  const nextPal = BUBBLE_PALETTE[(nextColor - 1) % BUBBLE_PALETTE.length];

  return {
    canvasRef,
    score,
    nextColor,
    shotsLeftToDrop,
    gameOver,
    scorePop,
    updateAimFromClient,
    fireBullet,
    pct,
    nextPal,
  };
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng, type SeededRng } from '../shared/rng';

interface ColorLinesConfig {
  seed: number;
  size: number;
  colors: number;
  minLine: number;
  targetScore?: number | null;
}

interface Props {
  config: ColorLinesConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

const BALL_STYLES = [
  { light: '#fda4af', mid: '#e11d48', dark: '#4c0519', swirl: '#ffe4e6', glow: 'rgba(244,63,94,0.55)' },
  { light: '#93c5fd', mid: '#2563eb', dark: '#172554', swirl: '#dbeafe', glow: 'rgba(59,130,246,0.55)' },
  { light: '#6ee7b7', mid: '#10b981', dark: '#022c22', swirl: '#d1fae5', glow: 'rgba(16,185,129,0.55)' },
  { light: '#fde047', mid: '#d97706', dark: '#451a03', swirl: '#fef9c3', glow: 'rgba(245,158,11,0.55)' },
  { light: '#d8b4fe', mid: '#9333ea', dark: '#2e1065', swirl: '#f3e8ff', glow: 'rgba(168,85,247,0.55)' },
  { light: '#67e8f9', mid: '#0891b2', dark: '#083344', swirl: '#cffafe', glow: 'rgba(6,182,212,0.55)' },
  { light: '#fdba74', mid: '#ea580c', dark: '#431407', swirl: '#ffedd5', glow: 'rgba(249,115,22,0.55)' },
];

type Pos = [number, number];

interface SpawnItem {
  r: number;
  c: number;
  color: number;
}

function BallOrb({
  color,
  small = false,
  bouncing = false,
  popping = false,
  spawning = false,
}: {
  color: number;
  small?: boolean;
  bouncing?: boolean;
  popping?: boolean;
  spawning?: boolean;
}) {
  const idx = (color - 1) % BALL_STYLES.length;
  const st = BALL_STYLES[idx];
  const gid = `marble-${idx}-${small ? 's' : 'l'}`;

  if (small) {
    return (
      <svg viewBox="0 0 32 32" className="w-[38%] h-[38%] animate-pulse pointer-events-none">
        <defs>
          <radialGradient id={gid} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor={st.light} />
            <stop offset="100%" stopColor={st.mid} />
          </radialGradient>
        </defs>
        <circle cx="16" cy="16" r="13" fill={`url(#${gid})`} opacity="0.9" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-[86%] h-[86%] pointer-events-none transition-transform ${
        bouncing ? 'animate-bounce scale-105' : ''
      } ${popping ? 'animate-orb-pop' : ''} ${spawning ? 'animate-ball-spawn' : ''}`}
      style={{ filter: `drop-shadow(0 4px 6px rgba(0,0,0,0.65)) drop-shadow(0 0 6px ${st.glow})` }}
    >
      <defs>
        <radialGradient id={gid} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="18%" stopColor={st.light} />
          <stop offset="60%" stopColor={st.mid} />
          <stop offset="100%" stopColor={st.dark} />
        </radialGradient>
      </defs>
      {/* Main 3D glass marble sphere */}
      <circle cx="32" cy="32" r="28" fill={`url(#${gid})`} stroke={st.light} strokeWidth="1.2" strokeOpacity="0.55" />
      {/* Internal crystal swirl / facet band */}
      <path
        d="M14 38 C22 24, 42 44, 50 26"
        fill="none"
        stroke={st.swirl}
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.32"
      />
      <path
        d="M18 44 A 22 22 0 0 0 50 34"
        fill="none"
        stroke={st.light}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.48"
      />
      {/* Glossy top-left studio light window */}
      <ellipse
        cx="23"
        cy="20"
        rx="10"
        ry="5.5"
        fill="#ffffff"
        opacity="0.78"
        transform="rotate(-32 23 20)"
      />
      <circle cx="16.5" cy="27.5" r="2.4" fill="#ffffff" opacity="0.72" />
    </svg>
  );
}

function findBallPath(grid: number[][], start: Pos, end: Pos): Pos[] | null {
  const N = grid.length;
  if (grid[end[0]][end[1]] !== 0) return null;
  const vis = Array.from({ length: N }, () => Array(N).fill(false));
  const parent = new Map<string, Pos>();
  const q: Pos[] = [start];
  vis[start[0]][start[1]] = true;

  let head = 0;
  while (head < q.length) {
    const [r, c] = q[head++];
    if (r === end[0] && c === end[1]) {
      const path: Pos[] = [end];
      let curKey = `${end[0]},${end[1]}`;
      while (parent.has(curKey)) {
        const p = parent.get(curKey)!;
        path.push(p);
        curKey = `${p[0]},${p[1]}`;
      }
      return path.reverse();
    }
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
      if (vis[nr][nc] || grid[nr][nc] !== 0) continue;
      vis[nr][nc] = true;
      parent.set(`${nr},${nc}`, [r, c]);
      q.push([nr, nc]);
    }
  }
  return null;
}

function findLines(grid: number[][], minLine: number): Set<string> {
  const N = grid.length;
  const matched = new Set<string>();
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const k = grid[r][c];
      if (!k) continue;
      for (const [dr, dc] of dirs) {
        const line: Pos[] = [[r, c]];
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < N && nc >= 0 && nc < N && grid[nr][nc] === k) {
          line.push([nr, nc]);
          nr += dr;
          nc += dc;
        }
        if (line.length >= minLine) {
          for (const [lr, lc] of line) matched.add(`${lr},${lc}`);
        }
      }
    }
  }
  return matched;
}

function pickUpcomingSpawns(rng: SeededRng, grid: number[][], colors: number, count = 3): SpawnItem[] {
  const empty: Pos[] = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid.length; c++) {
      if (grid[r][c] === 0) empty.push([r, c]);
    }
  }
  const picked = rng.shuffle(empty).slice(0, count);
  return picked.map(([r, c]) => ({ r, c, color: rng.int(1, colors + 1) }));
}

export function ColorLinesGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, size = 9, colors = 7, minLine = 5, targetScore = null } = config;
  const rngRef = useRef(createRng(seed));

  const initState = useMemo(() => {
    const rng = createRng(seed);
    const g = Array.from({ length: size }, () => Array(size).fill(0));
    const startBalls = pickUpcomingSpawns(rng, g, colors, 5);
    for (const s of startBalls) g[s.r][s.c] = s.color;
    const nextSpawns = pickUpcomingSpawns(rng, g, colors, 3);
    return { g, nextSpawns, rng };
  }, [seed, size, colors]);

  const [grid, setGrid] = useState<number[][]>(initState.g);
  const [spawns, setSpawns] = useState<SpawnItem[]>(initState.nextSpawns);
  const [selected, setSelected] = useState<Pos | null>(null);
  const [blockedCell, setBlockedCell] = useState<string | null>(null);
  const [animating, setAnimating] = useState(false);
  const [flyingBall, setFlyingBall] = useState<{ r: number; c: number; color: number } | null>(null);
  const [poppingKeys, setPoppingKeys] = useState<Set<string>>(new Set());
  const [spawnedKeys, setSpawnedKeys] = useState<Set<string>>(new Set());
  const [score, setScore] = useState(0);
  const [scorePop, setScorePop] = useState<string | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const scoreRef = useRef(0);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
      timersRef.current = [];
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rngRef.current = initState.rng;
    setGrid(initState.g.map((r) => r.slice()));
    setSpawns(initState.nextSpawns);
    setSelected(null);
    setBlockedCell(null);
    setAnimating(false);
    setFlyingBall(null);
    setPoppingKeys(new Set());
    setSpawnedKeys(new Set());
    setScore(0);
    scoreRef.current = 0;
    setScorePop(null);
    setGameOver(false);
  }, [initState]);

  const addPoints = useCallback(
    (clearedCount: number) => {
      if (clearedCount <= 0) return false;
      const pts = 10 + Math.max(0, clearedCount - minLine) * 5;
      const nextScore = scoreRef.current + pts;
      scoreRef.current = nextScore;
      setScore(nextScore);
      setScorePop(`+${pts}`);
      setTimeout(() => setScorePop(null), 900);

      const denom = targetScore ?? 200;
      onScoreRef.current(nextScore, Math.min(1, nextScore / denom));

      if (targetScore != null && nextScore >= targetScore && !disabledRef.current) {
        setGameOver(true);
        onFinishRef.current({ score: nextScore });
        return true;
      }
      return false;
    },
    [minLine, targetScore],
  );

  function schedule(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }

  function finishTurnAfterMove(boardAfterMove: number[][]) {
    // Kiem tra co tao thanh hang >= minLine sau khi di chuyen khong
    const matched = findLines(boardAfterMove, minLine);
    if (matched.size > 0) {
      setPoppingKeys(matched);
      schedule(() => {
        const cleared = boardAfterMove.map((row) => row.slice());
        for (const k of matched) {
          const [mr, mc] = k.split(',').map(Number);
          cleared[mr][mc] = 0;
        }
        setPoppingKeys(new Set());
        setGrid(cleared);
        // Giu nguyen 3 vien spawn cho luot sau khi da an diem
        const updatedSpawns = spawns.map((sp) => {
          if (cleared[sp.r][sp.c] === 0) return sp;
          const alt = pickUpcomingSpawns(rngRef.current, cleared, colors, 1)[0];
          return alt ? { ...alt, color: sp.color } : sp;
        });
        setSpawns(updatedSpawns);
        addPoints(matched.size);
        setAnimating(false);
      }, 240);
      return;
    }

    // Khong an diem -> moc 3 vien bi du bao len ban voi hieu ung spawn
    const withSpawns = boardAfterMove.map((row) => row.slice());
    const freshSet = new Set<string>();
    for (const sp of spawns) {
      if (withSpawns[sp.r][sp.c] === 0) {
        withSpawns[sp.r][sp.c] = sp.color;
        freshSet.add(`${sp.r},${sp.c}`);
      } else {
        const alt = pickUpcomingSpawns(rngRef.current, withSpawns, colors, 1)[0];
        if (alt) {
          withSpawns[alt.r][alt.c] = sp.color;
          freshSet.add(`${alt.r},${alt.c}`);
        }
      }
    }
    setGrid(withSpawns);
    setSpawnedKeys(freshSet);

    const spawnedMatches = findLines(withSpawns, minLine);
    if (spawnedMatches.size > 0) {
      schedule(() => {
        setSpawnedKeys(new Set());
        setPoppingKeys(spawnedMatches);
        schedule(() => {
          const cleared = withSpawns.map((row) => row.slice());
          for (const k of spawnedMatches) {
            const [mr, mc] = k.split(',').map(Number);
            cleared[mr][mc] = 0;
          }
          setPoppingKeys(new Set());
          setGrid(cleared);
          const nextPreview = pickUpcomingSpawns(rngRef.current, cleared, colors, 3);
          setSpawns(nextPreview);
          addPoints(spawnedMatches.size);
          setAnimating(false);
        }, 230);
      }, 220);
      return;
    }

    const nextPreview = pickUpcomingSpawns(rngRef.current, withSpawns, colors, 3);
    setSpawns(nextPreview);

    schedule(() => setSpawnedKeys(new Set()), 300);

    // Kiem tra het o trong
    const hasEmpty = withSpawns.some((row) => row.some((cell) => cell === 0));
    if (!hasEmpty) {
      setGameOver(true);
      onFinishRef.current({ score: scoreRef.current });
    }
    setAnimating(false);
  }

  function handleCellPress(r: number, c: number) {
    if (disabled || gameOver || animating) return;
    const val = grid[r][c];
    if (val > 0) {
      if (selected && selected[0] === r && selected[1] === c) {
        setSelected(null);
      } else {
        setSelected([r, c]);
      }
      return;
    }

    if (!selected) return;
    const path = findBallPath(grid, selected, [r, c]);
    if (!path) {
      const k = `${r},${c}`;
      setBlockedCell(k);
      schedule(() => setBlockedCell((cur) => (cur === k ? null : cur)), 320);
      return;
    }

    const movingColor = grid[selected[0]][selected[1]];
    setSelected(null);
    setAnimating(true);

    // Nhac vien bi khoi o xuat phat va luot muot 60fps bang requestAnimationFrame doc theo duong BFS
    const baseGrid = grid.map((row) => row.slice());
    baseGrid[path[0][0]][path[0][1]] = 0;
    setGrid(baseGrid);
    setFlyingBall({ r: path[0][0], c: path[0][1], color: movingColor });

    const segments = Math.max(1, path.length - 1);
    const totalMs = Math.min(340, Math.max(130, segments * 28));
    let startTs: number | null = null;

    const animateGlide = (ts: number) => {
      if (startTs === null) startTs = ts;
      const elapsed = ts - startTs;
      const rawT = Math.min(1, elapsed / totalMs);
      // Smooth ease-in-out
      const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      const exactIdx = t * segments;
      const i0 = Math.min(segments - 1, Math.floor(exactIdx));
      const frac = exactIdx - i0;
      const [r0, c0] = path[i0];
      const [r1, c1] = path[i0 + 1];
      setFlyingBall({
        r: r0 + (r1 - r0) * frac,
        c: c0 + (c1 - c0) * frac,
        color: movingColor,
      });

      if (rawT < 1) {
        rafRef.current = window.requestAnimationFrame(animateGlide);
      } else {
        rafRef.current = 0;
        setFlyingBall(null);
        const finalGrid = baseGrid.map((row) => row.slice());
        finalGrid[r][c] = movingColor;
        setGrid(finalGrid);
        finishTurnAfterMove(finalGrid);
      }
    };

    rafRef.current = window.requestAnimationFrame(animateGlide);
  }

  const spawnMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of spawns) m.set(`${s.r},${s.c}`, s.color);
    return m;
  }, [spawns]);

  const pct = targetScore != null ? Math.min(100, Math.round((score / targetScore) * 100)) : null;

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-5 select-none">
      {/* Top Line 98 HUD */}
      <div className="w-full max-w-[440px] flex items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 text-xs">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            {targetScore != null ? `Mục tiêu (${pct}%)` : 'Điểm Line 98'}
          </div>
          <div className="font-mono text-xl font-extrabold text-cyan-300">
            {score}
            {targetScore != null && <span className="text-xs text-slate-400 font-normal">/{targetScore}</span>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400">Sắp ra:</span>
          <div className="flex items-center gap-1.5 bg-slate-950 rounded-xl px-2.5 py-1.5 border border-slate-800">
            {spawns.map((sp, i) => (
              <div key={i} className="w-5 h-5 flex items-center justify-center">
                <BallOrb color={sp.color} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 9x9 Line 98 Board - fixed uniform rows & cols */}
      <div className="relative w-full max-w-[460px] aspect-square rounded-2xl bg-[#0d1424] border-2 border-slate-700/80 p-1.5 sm:p-2 shadow-2xl">
        <div className="relative w-full h-full">
          <div
            className="w-full h-full grid gap-[2px] sm:gap-[3px]"
            style={{
              gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
            }}
          >
            {grid.map((row, r) =>
              row.map((val, c) => {
                const key = `${r},${c}`;
                const isSel = selected?.[0] === r && selected?.[1] === c;
                const isBlocked = blockedCell === key;
                const isPopping = poppingKeys.has(key);
                const isSpawning = spawnedKeys.has(key);
                const previewColor = val === 0 ? spawnMap.get(key) : undefined;

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={disabled || gameOver}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleCellPress(r, c);
                    }}
                    className={`w-full h-full min-w-0 min-h-0 overflow-hidden rounded-lg flex items-center justify-center touch-manipulation cursor-pointer transition-colors duration-150 ${
                      isBlocked
                        ? 'bg-rose-500/35 border border-rose-400 animate-shake'
                        : isSel
                          ? 'bg-cyan-500/25 border border-cyan-300 shadow-[inset_0_0_12px_rgba(34,211,238,0.4)]'
                          : 'bg-gradient-to-b from-[#1e2943] to-[#131b2e] hover:from-[#263556] border border-slate-700/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.06)]'
                    }`}
                  >
                    {val > 0 ? (
                      <BallOrb
                        color={val}
                        bouncing={isSel}
                        popping={isPopping}
                        spawning={isSpawning}
                      />
                    ) : previewColor ? (
                      <BallOrb color={previewColor} small />
                    ) : null}
                  </button>
                );
              }),
            )}
          </div>

          {/* Floating 60fps gliding ball */}
          {flyingBall && (
            <div
              style={{
                left: `${(flyingBall.c / size) * 100}%`,
                top: `${(flyingBall.r / size) * 100}%`,
                width: `${100 / size}%`,
                height: `${100 / size}%`,
              }}
              className="absolute pointer-events-none flex items-center justify-center z-20 will-change-transform"
            >
              <BallOrb color={flyingBall.color} />
            </div>
          )}
        </div>

        {scorePop && (
          <div className="absolute top-6 left-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-mono font-extrabold text-sm shadow-[0_0_20px_rgba(52,211,153,0.75)] pointer-events-none animate-float-badge">
            {scorePop}
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 rounded-2xl bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
            {targetScore != null && score >= targetScore ? (
              <>
                <Sparkles className="w-9 h-9 text-emerald-400 mb-2" />
                <div className="text-lg font-extrabold text-emerald-300">HOÀN THÀNH LINE 98!</div>
                <div className="text-xs text-slate-200 mt-1">Đạt {score} điểm</div>
              </>
            ) : (
              <>
                <div className="text-xl font-extrabold text-rose-400">HẾT Ô TRỐNG!</div>
                <div className="text-xs text-slate-300 mt-1">Điểm đạt được: {score}</div>
              </>
            )}
          </div>
        )}
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Chạm bi để chọn, chạm ô trống có đường thông để di chuyển. Xếp {minLine}+ bi cùng màu thẳng hàng ngang, dọc hoặc chéo để ăn điểm!
      </p>
    </div>
  );
}

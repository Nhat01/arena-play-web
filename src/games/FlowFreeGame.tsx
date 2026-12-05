import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { createRng, type SeededRng } from '../shared/rng';

export type FlowVariant = 'square' | 'bridge' | 'hex';

interface FlowFreeConfig {
  seed: number;
  levels: number;
  gridSize: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
  variant?: FlowVariant;
}

interface Props {
  config: FlowFreeConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

type Cell = [number, number];

interface FlowPair {
  color: number;
  a: Cell;
  b: Cell;
}

interface FlowPuzzle {
  size: number;
  variant: FlowVariant;
  pairs: FlowPair[];
  bridges: Set<string>;
}

interface Geometry {
  width: number;
  height: number;
  centers: Array<{ cx: number; cy: number }>;
}

const DOT_COLORS = [
  { hex: '#ef4444', light: '#fca5a5', glow: 'rgba(239,68,68,0.55)' },
  { hex: '#3b82f6', light: '#93c5fd', glow: 'rgba(59,130,246,0.55)' },
  { hex: '#22c55e', light: '#86efac', glow: 'rgba(34,197,94,0.55)' },
  { hex: '#eab308', light: '#fef08a', glow: 'rgba(234,179,8,0.55)' },
  { hex: '#a855f7', light: '#d8b4fe', glow: 'rgba(168,85,247,0.55)' },
  { hex: '#06b6d4', light: '#67e8f9', glow: 'rgba(6,182,212,0.55)' },
  { hex: '#f97316', light: '#fdba74', glow: 'rgba(249,115,22,0.55)' },
  { hex: '#ec4899', light: '#f9a8d4', glow: 'rgba(236,72,153,0.55)' },
];

const VARIANT_LABEL: Record<FlowVariant, string> = {
  square: 'Lưới vuông',
  bridge: 'Cầu vượt',
  hex: 'Lục giác',
};

const keyOf = (r: number, c: number) => `${r},${c}`;
const sameCell = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

const SQUARE_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

// Pointy-top, odd-r offset: hang le lech sang phai.
const HEX_DIRS_EVEN: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0, -1],
  [-1, 0],
  [-1, -1],
  [1, 0],
  [1, -1],
];

const HEX_DIRS_ODD: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0, -1],
  [-1, 1],
  [-1, 0],
  [1, 1],
  [1, 0],
];

function neighborsOf(r: number, c: number, size: number, variant: FlowVariant): Cell[] {
  const deltas = variant === 'hex' ? (r & 1 ? HEX_DIRS_ODD : HEX_DIRS_EVEN) : SQUARE_DIRS;
  const out: Cell[] = [];
  for (const [dr, dc] of deltas) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push([nr, nc]);
  }
  return out;
}

/** Duong di ran phu kin luoi (snake), dung lam diem xuat phat cho backbite. */
function snakePath(size: number): Cell[] {
  const path: Cell[] = [];
  for (let r = 0; r < size; r++) {
    for (let i = 0; i < size; i++) {
      path.push([r, r % 2 === 0 ? i : size - 1 - i]);
    }
  }
  return path;
}

/** Xao tron duong Hamiltonian bang backbite de moi seed ra man khac nhau. */
function randomizePath(rng: SeededRng, initial: Cell[], size: number, variant: FlowVariant): Cell[] {
  let path = initial;
  const pos = new Map<string, number>();
  const reindex = () => {
    pos.clear();
    path.forEach(([r, c], i) => pos.set(keyOf(r, c), i));
  };
  reindex();

  const steps = Math.max(200, path.length * 10);
  for (let step = 0; step < steps; step++) {
    const fromHead = rng.next() < 0.5;
    const endIdx = fromHead ? 0 : path.length - 1;
    const [er, ec] = path[endIdx];
    const candidates: number[] = [];

    for (const [nr, nc] of neighborsOf(er, ec, size, variant)) {
      const idx = pos.get(keyOf(nr, nc));
      if (idx !== undefined && Math.abs(idx - endIdx) > 1) candidates.push(idx);
    }
    if (!candidates.length) continue;

    const cut = rng.pick(candidates);
    path = fromHead
      ? [...path.slice(0, cut).reverse(), ...path.slice(cut)]
      : [...path.slice(0, cut + 1), ...path.slice(cut + 1).reverse()];
    reindex();
  }
  return path;
}

function targetPairsFor(difficulty: string | undefined, size: number): number {
  if (difficulty === 'easy') return Math.max(3, size - 1);
  if (difficulty === 'extreme') return Math.min(8, size + 2);
  if (difficulty === 'hard') return Math.min(8, size + 1);
  return size;
}

function generatePuzzle(
  rng: SeededRng,
  size: number,
  variant: FlowVariant,
  targetPairs: number,
): FlowPuzzle {
  const path = randomizePath(rng, snakePath(size), size, variant);
  const total = path.length;
  const maxK = Math.min(8, Math.floor(total / 3));
  const k = Math.max(3, Math.min(maxK, targetPairs));

  // Chia duong di thanh k doan, moi doan >= 3 o => luon co loi giai 100%.
  const lengths = new Array<number>(k).fill(3);
  let rem = total - k * 3;
  while (rem > 0) {
    lengths[rng.int(0, k)]++;
    rem--;
  }

  const pairs: FlowPair[] = [];
  let cursor = 0;
  for (let i = 0; i < k; i++) {
    const seg = path.slice(cursor, cursor + lengths[i]);
    cursor += lengths[i];
    pairs.push({ color: i + 1, a: seg[0], b: seg[seg.length - 1] });
  }

  const bridges = new Set<string>();
  if (variant === 'bridge') {
    const endpoints = new Set<string>();
    for (const p of pairs) {
      endpoints.add(keyOf(p.a[0], p.a[1]));
      endpoints.add(keyOf(p.b[0], p.b[1]));
    }
    const want = Math.max(2, Math.round(total / 12));
    let guard = 0;
    while (bridges.size < want && guard < 200) {
      guard++;
      const [r, c] = path[rng.int(0, total)];
      const key = keyOf(r, c);
      if (!endpoints.has(key)) bridges.add(key);
    }
  }

  return { size, variant, pairs, bridges };
}

function buildGeometry(size: number, variant: FlowVariant): Geometry {
  if (variant === 'hex') {
    const R = 100;
    const pad = 18;
    const hw = Math.sqrt(3) * R;
    const vh = 1.5 * R;
    const width = hw * (size + 0.5) + pad * 2;
    const height = R * (1.5 * size + 0.5) + pad * 2;
    const centers: Geometry['centers'] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        centers.push({
          cx: pad + hw * (c + 0.5 * (r & 1)),
          cy: pad + R + vh * r,
        });
      }
    }
    return { width, height, centers };
  }

  const width = size * 100;
  const height = size * 100;
  const centers: Geometry['centers'] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      centers.push({ cx: c * 100 + 50, cy: r * 100 + 50 });
    }
  }
  return { width, height, centers };
}

function hexPoints(cx: number, cy: number, radius: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 90);
    pts.push(`${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

function isPairConnected(pair: FlowPair, path: Cell[] | undefined): boolean {
  if (!path || path.length < 2) return false;
  const first = path[0];
  const last = path[path.length - 1];
  return (
    (sameCell(first, pair.a) && sameCell(last, pair.b)) ||
    (sameCell(first, pair.b) && sameCell(last, pair.a))
  );
}

export function FlowFreeGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const totalLevels = Math.max(1, Math.min(8, Math.floor(Number(config.levels) || 3)));
  const variant: FlowVariant =
    config.variant === 'bridge' || config.variant === 'hex' ? config.variant : 'square';
  const maxSize = variant === 'hex' ? 7 : 8;
  const size = Math.max(5, Math.min(maxSize, Math.floor(Number(config.gridSize) || 6)));
  const difficulty = config.difficulty ?? 'medium';

  const puzzles = useMemo(() => {
    const rng = createRng(config.seed);
    const target = targetPairsFor(difficulty, size);
    return Array.from({ length: totalLevels }, () => generatePuzzle(rng, size, variant, target));
  }, [config.seed, totalLevels, size, variant, difficulty]);

  const [levelIdx, setLevelIdx] = useState(0);
  const level = puzzles[Math.min(levelIdx, puzzles.length - 1)] ?? puzzles[0]!;
  const geometry = useMemo(() => buildGeometry(level.size, level.variant), [level.size, level.variant]);

  const [paths, setPaths] = useState<Record<number, Cell[]>>({});
  const [drawingColor, setDrawingColor] = useState<number | null>(null);
  const boardRef = useRef<SVGSVGElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    setLevelIdx(0);
    setPaths({});
    setDrawingColor(null);
    finishedRef.current = false;
  }, [puzzles]);

  const endpointMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of level.pairs) {
      map.set(keyOf(p.a[0], p.a[1]), p.color);
      map.set(keyOf(p.b[0], p.b[1]), p.color);
    }
    return map;
  }, [level]);

  const connectedPairs = useMemo(
    () => level.pairs.filter((p) => isPairConnected(p, paths[p.color])).length,
    [level, paths],
  );

  const completedColors = useMemo(
    () => new Set(level.pairs.filter((p) => isPairConnected(p, paths[p.color])).map((p) => p.color)),
    [level, paths],
  );

  const cellTint = useMemo(() => {
    const map = new Map<string, number>();
    for (const [kStr, arr] of Object.entries(paths)) {
      const color = Number(kStr);
      for (const [r, c] of arr ?? []) map.set(keyOf(r, c), color);
    }
    return map;
  }, [paths]);

  const levelDone = connectedPairs === level.pairs.length;
  const clearedCount = levelIdx + (levelDone ? 1 : 0);
  const wonAll = levelDone && clearedCount >= totalLevels;

  useEffect(() => {
    const prog = Math.min(
      1,
      (levelIdx + connectedPairs / Math.max(1, level.pairs.length)) / Math.max(1, totalLevels),
    );
    onScoreChange(Math.min(totalLevels, clearedCount), prog);
  }, [clearedCount, levelIdx, connectedPairs, level.pairs.length, totalLevels, onScoreChange]);

  useEffect(() => {
    if (!wonAll || disabled || finishedRef.current) return;
    finishedRef.current = true;
    onFinish({ score: totalLevels });
  }, [wonAll, disabled, totalLevels, onFinish]);

  useEffect(() => {
    if (!levelDone || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      setLevelIdx((i) => i + 1);
      setPaths({});
      setDrawingColor(null);
    }, 380);
    return () => window.clearTimeout(id);
  }, [levelDone, levelIdx, totalLevels]);

  const getCellFromPoint = useCallback(
    (clientX: number, clientY: number): Cell | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
        return null;
      }

      // Doi toa do man hinh -> toa do viewBox (tinh ca letterbox cua preserveAspectRatio).
      const scale = Math.min(rect.width / geometry.width, rect.height / geometry.height);
      const ox = (rect.width - geometry.width * scale) / 2;
      const oy = (rect.height - geometry.height * scale) / 2;
      const vx = (clientX - rect.left - ox) / scale;
      const vy = (clientY - rect.top - oy) / scale;

      let best = -1;
      let bestD = Infinity;
      for (let r = 0; r < level.size; r++) {
        for (let c = 0; c < level.size; c++) {
          const { cx, cy } = geometry.centers[r * level.size + c];
          const d = (vx - cx) * (vx - cx) + (vy - cy) * (vy - cy);
          if (d < bestD) {
            bestD = d;
            best = r * level.size + c;
          }
        }
      }

      const limit = level.variant === 'hex' ? 100 : 72;
      if (best < 0 || bestD > limit * limit) return null;
      return [Math.floor(best / level.size), best % level.size];
    },
    [geometry, level.size, level.variant],
  );

  const extendPathTo = useCallback(
    (color: number, cell: Cell) => {
      const epColor = endpointMap.get(keyOf(cell[0], cell[1]));
      if (epColor && epColor !== color) return;

      setPaths((prev) => {
        const cur = prev[color] ?? [];
        if (!cur.length) return prev;
        const tip = cur[cur.length - 1];
        if (sameCell(tip, cell)) return prev;

        // Keo lui tren chinh duong dang ve => cat bot.
        const existingIdx = cur.findIndex((p) => sameCell(p, cell));
        if (existingIdx >= 0) {
          return { ...prev, [color]: cur.slice(0, existingIdx + 1) };
        }

        // Da noi toi dich thi khong ve dai them.
        const pair = level.pairs.find((p) => p.color === color);
        if (pair && cur.length >= 2) {
          const start = cur[0];
          const isCompletedTip =
            (sameCell(start, pair.a) && sameCell(tip, pair.b)) ||
            (sameCell(start, pair.b) && sameCell(tip, pair.a));
          if (isCompletedTip) return prev;
        }

        const adjacent = neighborsOf(tip[0], tip[1], level.size, level.variant).some(
          ([nr, nc]) => nr === cell[0] && nc === cell[1],
        );
        if (!adjacent) return prev;

        const isBridge =
          level.variant === 'bridge' && level.bridges.has(keyOf(cell[0], cell[1]));

        const next: Record<number, Cell[]> = { ...prev };
        if (!isBridge) {
          // Cat duong mau khac neu di ngang qua (tru o cau vuot).
          for (const [kStr, arr] of Object.entries(next)) {
            const k = Number(kStr);
            if (k === color || !arr) continue;
            const hit = arr.findIndex((p) => sameCell(p, cell));
            if (hit >= 0) next[k] = arr.slice(0, hit);
          }
        }
        next[color] = [...cur, cell];
        return next;
      });
    },
    [endpointMap, level],
  );

  useEffect(() => {
    if (drawingColor === null) return;
    const onMove = (e: PointerEvent) => {
      const cell = getCellFromPoint(e.clientX, e.clientY);
      if (cell) extendPathTo(drawingColor, cell);
    };
    const onUp = () => setDrawingColor(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drawingColor, getCellFromPoint, extendPathTo]);

  function handleBoardPointerDown(clientX: number, clientY: number) {
    if (disabled || levelDone) return;
    const cell = getCellFromPoint(clientX, clientY);
    if (!cell) return;

    const epColor = endpointMap.get(keyOf(cell[0], cell[1]));
    if (epColor) {
      setPaths((prev) => ({ ...prev, [epColor]: [cell] }));
      setDrawingColor(epColor);
      return;
    }

    // Tiep tuc keo tu mot o nam tren duong co san.
    for (const [kStr, arr] of Object.entries(paths)) {
      const k = Number(kStr);
      const hit = arr.findIndex((p) => sameCell(p, cell));
      if (hit >= 0) {
        setPaths((prev) => ({ ...prev, [k]: arr.slice(0, hit + 1) }));
        setDrawingColor(k);
        return;
      }
    }
  }

  const isHex = level.variant === 'hex';
  const cellShapeRadius = 86;

  return (
    <div className="flex flex-col items-center gap-3.5 p-2 sm:p-5 select-none">
      {/* Toolbar */}
      <div className="w-full max-w-[470px] flex flex-wrap items-center justify-between gap-2 text-xs rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 shadow-lg">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-semibold text-slate-200">
            Màn{' '}
            <strong className="font-mono text-cyan-300">
              {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
            </strong>
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-mono font-bold text-emerald-300">
            Cặp: {connectedPairs}/{level.pairs.length}
          </span>
          <span className="px-2 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-indigo-300">
            {VARIANT_LABEL[level.variant]}
          </span>
        </div>

        <button
          type="button"
          disabled={disabled || levelDone}
          onClick={() => {
            setPaths({});
            setDrawingColor(null);
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 transition active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Xóa bảng
        </button>
      </div>

      {/* Board */}
      <div className="relative w-full max-w-[470px]">
        <div className="rounded-3xl bg-gradient-to-b from-[#0b1326] to-[#060a14] border-2 border-slate-700/80 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden">
          <svg
            ref={boardRef}
            viewBox={`0 0 ${geometry.width} ${geometry.height}`}
            className="block w-full touch-none cursor-crosshair select-none"
            style={{ aspectRatio: `${geometry.width} / ${geometry.height}` }}
            onPointerDown={(e) => {
              e.preventDefault();
              handleBoardPointerDown(e.clientX, e.clientY);
            }}
          >
            <defs>
              {DOT_COLORS.map((col, idx) => (
                <radialGradient key={idx} id={`flow-dot-${idx}`} cx="35%" cy="30%" r="65%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="30%" stopColor={col.light} />
                  <stop offset="70%" stopColor={col.hex} />
                  <stop offset="100%" stopColor="#090d16" />
                </radialGradient>
              ))}
            </defs>

            {/* O luoi */}
            {Array.from({ length: level.size * level.size }, (_, idx) => {
              const r = Math.floor(idx / level.size);
              const c = idx % level.size;
              const { cx, cy } = geometry.centers[idx];
              const tintColor = cellTint.get(keyOf(r, c));
              const tint = tintColor ? DOT_COLORS[(tintColor - 1) % DOT_COLORS.length] : null;
              const complete = tintColor ? completedColors.has(tintColor) : false;
              const fill = tint ? `${tint.hex}${complete ? '33' : '18'}` : 'rgba(15,23,42,0.72)';
              const stroke = tint ? `${tint.hex}${complete ? '88' : '45'}` : 'rgba(51,65,85,0.45)';

              return isHex ? (
                <polygon
                  key={idx}
                  points={hexPoints(cx, cy, cellShapeRadius)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={2}
                />
              ) : (
                <rect
                  key={idx}
                  x={cx - 46}
                  y={cy - 46}
                  width={92}
                  height={92}
                  rx={14}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={2}
                />
              );
            })}

            {/* O cau vuot */}
            {level.variant === 'bridge' &&
              [...level.bridges].map((bridgeKey) => {
                const [r, c] = bridgeKey.split(',').map(Number);
                const { cx, cy } = geometry.centers[r * level.size + c];
                return (
                  <g key={`bridge-${bridgeKey}`}>
                    <rect
                      x={cx - 13}
                      y={cy - 13}
                      width={26}
                      height={26}
                      rx={4}
                      transform={`rotate(45 ${cx} ${cy})`}
                      fill="#0b1120"
                      stroke="#94a3b8"
                      strokeWidth={2}
                      opacity={0.9}
                    />
                    <line x1={cx - 7} y1={cy} x2={cx + 7} y2={cy} stroke="#94a3b8" strokeWidth={2} />
                  </g>
                );
              })}

            {/* Duong noi */}
            {level.pairs.map((pair) => {
              const arr = paths[pair.color];
              if (!arr || arr.length < 2) return null;
              const col = DOT_COLORS[(pair.color - 1) % DOT_COLORS.length];
              const complete = completedColors.has(pair.color);
              const pts = arr
                .map(([r, c]) => {
                  const { cx, cy } = geometry.centers[r * level.size + c];
                  return `${cx},${cy}`;
                })
                .join(' ');
              return (
                <g key={`pipe-${pair.color}`}>
                  <polyline
                    points={pts}
                    fill="none"
                    stroke={col.glow}
                    strokeWidth={isHex ? 28 : 46}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={complete ? 0.7 : 0.4}
                  />
                  <polyline
                    points={pts}
                    fill="none"
                    stroke={col.hex}
                    strokeWidth={isHex ? 16 : 26}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points={pts}
                    fill="none"
                    stroke={col.light}
                    strokeWidth={isHex ? 5 : 8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={complete ? 0.9 : 0.55}
                    strokeDasharray={complete ? '14 12' : undefined}
                    className={complete ? 'animate-pipe-flow' : undefined}
                  />
                </g>
              );
            })}

            {/* Diem dau / cuoi */}
            {level.pairs.map((pair) => {
              const colIdx = (pair.color - 1) % DOT_COLORS.length;
              const col = DOT_COLORS[colIdx];
              const complete = completedColors.has(pair.color);
              return [pair.a, pair.b].map(([r, c], ei) => {
                const { cx, cy } = geometry.centers[r * level.size + c];
                const rad = isHex ? 22 : 30;
                return (
                  <g key={`dot-${pair.color}-${ei}`}>
                    <circle cx={cx} cy={cy} r={rad + 7} fill={col.glow} opacity={complete ? 0.8 : 0.4} />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={rad + 3}
                      fill="#090f1e"
                      stroke="#475569"
                      strokeWidth={2}
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={rad}
                      fill={`url(#flow-dot-${colIdx})`}
                      stroke={complete ? '#ffffff' : col.light}
                      strokeWidth={complete ? 3 : 2}
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={rad * 0.34}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={2}
                      opacity={0.6}
                    />
                  </g>
                );
              });
            })}
          </svg>
        </div>

        {levelDone && !wonAll && (
          <div className="absolute inset-0 rounded-3xl bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center pointer-events-none animate-pop">
            <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Qua màn {levelIdx + 1}!
            </div>
          </div>
        )}
      </div>

      <p className="text-[11px] text-slate-400 text-center max-w-md">
        {level.variant === 'hex'
          ? 'Kéo từ chấm tròn màu này sang chấm cùng màu theo 6 hướng của lục giác, không cắt đường màu khác.'
          : level.variant === 'bridge'
            ? 'Kéo nối các cặp chấm cùng màu. Ô hình thoi là cầu vượt: hai đường khác màu được phép cắt nhau tại đó.'
            : 'Chạm và kéo từ chấm tròn màu này sang chấm tròn cùng màu mà không cắt đường màu khác.'}
      </p>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Đã nối hoàn hảo toàn bộ các màn!
        </div>
      )}
    </div>
  );
}

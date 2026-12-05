import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { createRng, type SeededRng } from '../shared/rng';

interface ConnectDotsConfig {
  seed: number;
  levels: number;
  gridSize: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

interface Props {
  config: ConnectDotsConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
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

type Cell = [number, number];

interface PuzzleLevel {
  size: number;
  pairs: Array<{ color: number; a: Cell; b: Cell }>;
}

function generateHamiltonianPuzzle(rng: SeededRng, size: number, targetPairs: number): PuzzleLevel {
  // Khoi tao duong di ran phu kin luoi size x size
  let path: Cell[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      path.push([r, r % 2 === 0 ? c : size - 1 - c]);
    }
  }

  // Random hoa duong di bang thuat toan backbite
  const dirs: Cell[] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (let step = 0; step < 320; step++) {
    const fromHead = rng.next() < 0.5;
    const endIdx = fromHead ? 0 : path.length - 1;
    const [er, ec] = path[endIdx];
    const neighbors: number[] = [];

    for (const [dr, dc] of dirs) {
      const nr = er + dr;
      const nc = ec + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const idx = path.findIndex(([pr, pc]) => pr === nr && pc === nc);
      if (idx >= 0 && Math.abs(idx - endIdx) > 1) {
        neighbors.push(idx);
      }
    }
    if (neighbors.length === 0) continue;
    const cutIdx = rng.pick(neighbors);
    if (fromHead) {
      path = [...path.slice(0, cutIdx).reverse(), ...path.slice(cutIdx)];
    } else {
      path = [...path.slice(0, cutIdx + 1), ...path.slice(cutIdx + 1).reverse()];
    }
  }

  // Chia duong di thanh K doan co do dai >= 3 (dam bao luon giai duoc 100%)
  const total = path.length;
  const maxK = Math.min(8, Math.floor(total / 4));
  const k = Math.max(4, Math.min(maxK, targetPairs));
  const lengths = Array(k).fill(4);
  let rem = total - k * 4;
  while (rem > 0) {
    lengths[rng.int(0, k)]++;
    rem--;
  }

  const pairs: PuzzleLevel['pairs'] = [];
  let cursor = 0;
  for (let i = 0; i < k; i++) {
    const seg = path.slice(cursor, cursor + lengths[i]);
    cursor += lengths[i];
    pairs.push({
      color: i + 1,
      a: seg[0],
      b: seg[seg.length - 1],
    });
  }

  return { size, pairs };
}

function sameCell(p: Cell, q: Cell): boolean {
  return p[0] === q[0] && p[1] === q[1];
}

export function ConnectDotsGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, levels: totalLevels, gridSize = 6, difficulty = 'medium' } = config;

  const puzzles = useMemo(() => {
    const rng = createRng(seed);
    const pairTarget =
      difficulty === 'easy'
        ? Math.max(4, gridSize - 1)
        : difficulty === 'extreme'
          ? Math.min(8, gridSize + 1)
          : gridSize;
    return Array.from({ length: totalLevels }, () => generateHamiltonianPuzzle(rng, gridSize, pairTarget));
  }, [seed, totalLevels, gridSize, difficulty]);

  const [levelIdx, setLevelIdx] = useState(0);
  const level = puzzles[levelIdx] ?? puzzles[0];
  const [paths, setPaths] = useState<Record<number, Cell[]>>({});
  const [drawingColor, setDrawingColor] = useState<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLevelIdx(0);
    setPaths({});
    setDrawingColor(null);
  }, [puzzles]);

  const endpointMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of level.pairs) {
      map.set(`${p.a[0]},${p.a[1]}`, p.color);
      map.set(`${p.b[0]},${p.b[1]}`, p.color);
    }
    return map;
  }, [level]);

  const connectedPairs = useMemo(() => {
    let cnt = 0;
    for (const p of level.pairs) {
      const line = paths[p.color];
      if (!line || line.length < 2) continue;
      const first = line[0];
      const last = line[line.length - 1];
      if ((sameCell(first, p.a) && sameCell(last, p.b)) || (sameCell(first, p.b) && sameCell(last, p.a))) {
        cnt++;
      }
    }
    return cnt;
  }, [level, paths]);

  const levelDone = connectedPairs === level.pairs.length;
  const clearedCount = levelIdx + (levelDone ? 1 : 0);
  const wonAll = clearedCount >= totalLevels && levelDone;

  const completedColors = useMemo(() => {
    const s = new Set<number>();
    for (const p of level.pairs) {
      const line = paths[p.color];
      if (!line || line.length < 2) continue;
      const first = line[0];
      const last = line[line.length - 1];
      if ((sameCell(first, p.a) && sameCell(last, p.b)) || (sameCell(first, p.b) && sameCell(last, p.a))) {
        s.add(p.color);
      }
    }
    return s;
  }, [level, paths]);

  const filledCellsCount = useMemo(() => {
    const seen = new Set<string>();
    for (const arr of Object.values(paths)) {
      if (!arr) continue;
      for (const [r, c] of arr) seen.add(`${r},${c}`);
    }
    return seen.size;
  }, [paths]);
  const coveragePct = Math.round((filledCellsCount / (level.size * level.size)) * 100);

  useEffect(() => {
    const prog = Math.min(
      1,
      (levelIdx + connectedPairs / Math.max(1, level.pairs.length)) / Math.max(1, totalLevels),
    );
    onScoreChange(Math.min(totalLevels, clearedCount), prog);
    if (wonAll && !disabled) {
      onFinish({ score: totalLevels });
    }
  }, [clearedCount, levelIdx, connectedPairs, level.pairs.length, totalLevels, wonAll, disabled, onScoreChange, onFinish]);

  useEffect(() => {
    if (!levelDone || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      setLevelIdx((i) => i + 1);
      setPaths({});
      setDrawingColor(null);
    }, 380);
    return () => clearTimeout(id);
  }, [levelDone, levelIdx, totalLevels]);

  const getCellFromPoint = useCallback(
    (clientX: number, clientY: number): Cell | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
        return null;
      }
      const c = Math.floor(((clientX - rect.left) / rect.width) * level.size);
      const r = Math.floor(((clientY - rect.top) / rect.height) * level.size);
      if (r < 0 || r >= level.size || c < 0 || c >= level.size) return null;
      return [r, c];
    },
    [level.size],
  );

  const extendPathTo = useCallback(
    (color: number, cell: Cell) => {
      const epColor = endpointMap.get(`${cell[0]},${cell[1]}`);
      if (epColor && epColor !== color) return;

      setPaths((prev) => {
        const cur = prev[color] ?? [];
        if (cur.length === 0) return prev;
        const tip = cur[cur.length - 1];
        if (sameCell(tip, cell)) return prev;

        // Backtrack neu keo lui lai tren chinh duong dang ve
        const existingIdx = cur.findIndex((p) => sameCell(p, cell));
        if (existingIdx >= 0) {
          return { ...prev, [color]: cur.slice(0, existingIdx + 1) };
        }

        // Neu dau day da noi toi dich kia roi thi khong ve dai them nua
        const pair = level.pairs.find((p) => p.color === color);
        if (pair && cur.length >= 2) {
          const start = cur[0];
          const isCompletedTip =
            (sameCell(start, pair.a) && sameCell(tip, pair.b)) ||
            (sameCell(start, pair.b) && sameCell(tip, pair.a));
          if (isCompletedTip) return prev;
        }

        // Phai ke canh theo 4 huong
        if (Math.abs(tip[0] - cell[0]) + Math.abs(tip[1] - cell[1]) !== 1) {
          return prev;
        }

        // Cat duong mau khac neu di ngang qua
        const next: Record<number, Cell[]> = { ...prev };
        for (const [kStr, arr] of Object.entries(next)) {
          const k = Number(kStr);
          if (k === color || !arr) continue;
          const hit = arr.findIndex((p) => sameCell(p, cell));
          if (hit >= 0) {
            next[k] = arr.slice(0, hit);
          }
        }
        next[color] = [...cur, cell];
        return next;
      });
    },
    [endpointMap, level.pairs],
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
    const epColor = endpointMap.get(`${cell[0]},${cell[1]}`);
    if (epColor) {
      setPaths((prev) => ({ ...prev, [epColor]: [cell] }));
      setDrawingColor(epColor);
      return;
    }
    // Tiep tuc keo tu mot o nam tren duong co san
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

  return (
    <div className="flex flex-col items-center gap-3.5 p-2 sm:p-5 select-none">
      {/* Toolbar */}
      <div className="w-full max-w-[460px] flex flex-wrap items-center justify-between gap-2 text-xs rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 shadow-lg">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 font-semibold text-slate-200">
            Màn{' '}
            <strong className="font-mono text-cyan-300">
              {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
            </strong>
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-mono font-bold text-emerald-300">
            Cặp: {connectedPairs}/{level.pairs.length}
          </span>
          <span className="px-2 py-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-slate-400">
            {coveragePct}% lưới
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
      <div
        ref={boardRef}
        onPointerDown={(e) => {
          e.preventDefault();
          handleBoardPointerDown(e.clientX, e.clientY);
        }}
        className="relative w-full max-w-[430px] aspect-square rounded-3xl bg-gradient-to-b from-[#0b1326] to-[#060a14] border-2 border-slate-700/80 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden touch-none cursor-crosshair"
      >
        {/* Grid cells */}
        <div
          className="w-full h-full grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${level.size}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${level.size}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: level.size * level.size }, (_, idx) => {
            const r = Math.floor(idx / level.size);
            const c = idx % level.size;
            let cellTint: string | null = null;
            let cellComplete = false;
            for (const [kStr, arr] of Object.entries(paths)) {
              if (arr.some((p) => p[0] === r && p[1] === c)) {
                const k = Number(kStr);
                cellTint = DOT_COLORS[(k - 1) % DOT_COLORS.length].hex;
                cellComplete = completedColors.has(k);
                break;
              }
            }
            return (
              <div
                key={idx}
                className="rounded-lg sm:rounded-xl border transition-all duration-150"
                style={{
                  borderColor: cellComplete
                    ? `${cellTint}66`
                    : cellTint
                      ? `${cellTint}35`
                      : 'rgba(51,65,85,0.45)',
                  backgroundColor: cellComplete
                    ? `${cellTint}26`
                    : cellTint
                      ? `${cellTint}15`
                      : 'rgba(15,23,42,0.72)',
                  boxShadow: cellComplete
                    ? `inset 0 0 12px ${cellTint}2e`
                    : 'inset 0 2px 4px rgba(0,0,0,0.45)',
                }}
              />
            );
          })}
        </div>

        {/* SVG Neon Pipes + 3D Glowing Orbs */}
        <svg
          viewBox={`0 0 ${level.size * 100} ${level.size * 100}`}
          className="absolute inset-1.5 w-[calc(100%-12px)] h-[calc(100%-12px)] pointer-events-none"
        >
          <defs>
            {DOT_COLORS.map((col, idx) => (
              <radialGradient key={idx} id={`dot-grad-${idx}`} cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="28%" stopColor={col.light} />
                <stop offset="68%" stopColor={col.hex} />
                <stop offset="100%" stopColor="#090d16" stopOpacity="0.9" />
              </radialGradient>
            ))}
          </defs>

          {/* Pipes */}
          {level.pairs.map((pair) => {
            const arr = paths[pair.color];
            if (!arr || arr.length < 2) return null;
            const col = DOT_COLORS[(pair.color - 1) % DOT_COLORS.length];
            const isComplete = completedColors.has(pair.color);
            const isActive = drawingColor === pair.color;
            const pts = arr.map(([r, c]) => `${c * 100 + 50},${r * 100 + 50}`).join(' ');
            const tip = arr[arr.length - 1];
            return (
              <g key={`pipe-${pair.color}`}>
                <polyline
                  points={pts}
                  fill="none"
                  stroke={col.glow}
                  strokeWidth={isComplete ? 46 : 38}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={isComplete ? 0.72 : 0.45}
                />
                <polyline
                  points={pts}
                  fill="none"
                  stroke={col.hex}
                  strokeWidth="26"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={pts}
                  fill="none"
                  stroke={col.light}
                  strokeWidth={isComplete ? 9 : 7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={isComplete ? '16 14' : undefined}
                  className={isComplete ? 'animate-pipe-flow' : undefined}
                  opacity={isComplete ? 0.85 : 0.55}
                />
                {isActive && (
                  <circle
                    cx={tip[1] * 100 + 50}
                    cy={tip[0] * 100 + 50}
                    r="24"
                    fill={col.light}
                    opacity="0.35"
                  />
                )}
              </g>
            );
          })}

          {/* Endpoints - Handcrafted 3D Crystal Jewel Orbs */}
          {level.pairs.map((pair) => {
            const colIdx = (pair.color - 1) % DOT_COLORS.length;
            const col = DOT_COLORS[colIdx];
            const isComplete = completedColors.has(pair.color);
            const isDrawing = drawingColor === pair.color;
            return [pair.a, pair.b].map(([r, c], ei) => {
              const cx = c * 100 + 50;
              const cy = r * 100 + 50;
              const orbR = isDrawing ? 33 : 30;
              return (
                <g key={`dot-${pair.color}-${ei}`}>
                  {/* Outer halo & titanium socket */}
                  <circle cx={cx} cy={cy} r={orbR + 9} fill={col.glow} opacity={isComplete ? 0.85 : 0.45} />
                  <circle cx={cx} cy={cy} r={orbR + 4} fill="#090f1e" stroke="#475569" strokeWidth="2.5" />
                  {(isComplete || isDrawing) && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={orbR + 11}
                      fill="none"
                      stroke={col.light}
                      strokeWidth="3"
                      strokeDasharray={isComplete ? undefined : '8 6'}
                      opacity={isDrawing ? 0.9 : 0.6}
                    />
                  )}
                  {/* 3D Crystal sphere body */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={orbR}
                    fill={`url(#dot-grad-${colIdx})`}
                    stroke={isComplete ? '#ffffff' : col.light}
                    strokeWidth={isComplete ? 3.5 : 2}
                  />
                  {/* Bottom-right internal caustic reflection */}
                  <path
                    d={`M ${cx - 10} ${cy + 16} A 20 20 0 0 0 ${cx + 18} ${cy - 4}`}
                    fill="none"
                    stroke={col.light}
                    strokeWidth="4"
                    strokeLinecap="round"
                    opacity="0.5"
                  />
                  {/* Inner glowing emblem */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={orbR * 0.36}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    opacity="0.65"
                  />
                  <circle cx={cx} cy={cy} r={orbR * 0.16} fill="#ffffff" opacity="0.85" />
                  {/* Top-left glossy curved specular shine */}
                  <ellipse
                    cx={cx - 10}
                    cy={cy - 12}
                    rx="11"
                    ry="5.5"
                    fill="#ffffff"
                    opacity="0.72"
                    transform={`rotate(-32 ${cx - 10} ${cy - 12})`}
                  />
                  <circle cx={cx - 16} cy={cy - 4} r="2.6" fill="#ffffff" opacity="0.75" />
                </g>
              );
            });
          })}
        </svg>

        {levelDone && !wonAll && (
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center pointer-events-none animate-pop">
            <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Qua màn {levelIdx + 1}!
            </div>
          </div>
        )}
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Chạm và kéo từ chấm tròn màu này sang chấm tròn cùng màu mà không cắt đường màu khác.
      </p>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Đã nối hoàn hảo toàn bộ các màn!
        </div>
      )}
    </div>
  );
}

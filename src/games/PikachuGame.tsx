import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';
import { PikachuSprite, PIKACHU_NAMES } from './pikachuSprites';
import { toast } from '../components/Toast';

export type GravityMode =
  | 'none'
  | 'down'
  | 'up'
  | 'left'
  | 'right'
  | 'center-v'
  | 'center-h'
  | 'split-h'
  | 'diag-dl'
  | 'diag-dr';

export const GRAVITY_LABELS: Record<GravityMode, string> = {
  none: 'Đứng yên (Dễ)',
  down: 'Rơi xuống dưới',
  up: 'Trôi lên trên',
  left: 'Dồn sang trái',
  right: 'Dồn sang phải',
  'center-v': 'Hút vào giữa (Dọc)',
  'center-h': 'Hút vào giữa (Ngang)',
  'split-h': 'Tách ra 2 bên',
  'diag-dl': 'Rơi xuống + Dồn trái',
  'diag-dr': 'Rơi xuống + Dồn phải',
};

interface PikachuConfig {
  seed: number;
  rows: number;
  cols: number;
  kinds: number;
  gravity?: GravityMode;
  totalPairs: number;
}

interface Props {
  config: PikachuConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

type Point = { r: number; c: number };

function findConnectPath(grid: number[][], a: Point, b: Point): Point[] | null {
  if (a.r === b.r && a.c === b.c) return null;
  if (grid[a.r][a.c] === 0 || grid[a.r][a.c] !== grid[b.r][b.c]) return null;

  const R = grid.length;
  const C = grid[0].length;
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  const best = Array.from({ length: R }, () =>
    Array.from({ length: C }, () => [99, 99, 99, 99]),
  );

  interface Node {
    r: number;
    c: number;
    dir: number;
    turns: number;
    path: Point[];
  }
  const q: Node[] = [];

  for (let d = 0; d < 4; d++) {
    const nr = a.r + dirs[d][0];
    const nc = a.c + dirs[d][1];
    if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
    if (nr === b.r && nc === b.c) return [a, b];
    if (grid[nr][nc] === 0) {
      best[nr][nc][d] = 0;
      q.push({ r: nr, c: nc, dir: d, turns: 0, path: [a, { r: nr, c: nc }] });
    }
  }

  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    for (let d = 0; d < 4; d++) {
      const nTurns = cur.turns + (d === cur.dir ? 0 : 1);
      if (nTurns > 2) continue;
      const nr = cur.r + dirs[d][0];
      const nc = cur.c + dirs[d][1];
      if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
      if (nr === b.r && nc === b.c) {
        return [...cur.path, b];
      }
      if (grid[nr][nc] !== 0) continue;
      if (best[nr][nc][d] <= nTurns) continue;
      best[nr][nc][d] = nTurns;
      q.push({ r: nr, c: nc, dir: d, turns: nTurns, path: [...cur.path, { r: nr, c: nc }] });
    }
  }
  return null;
}

function findAnyPair(grid: number[][]): [Point, Point] | null {
  const byKind = new Map<number, Point[]>();
  for (let r = 1; r < grid.length - 1; r++) {
    for (let c = 1; c < grid[0].length - 1; c++) {
      const k = grid[r][c];
      if (k > 0) {
        const list = byKind.get(k) ?? [];
        list.push({ r, c });
        byKind.set(k, list);
      }
    }
  }
  for (const pts of byKind.values()) {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (findConnectPath(grid, pts[i], pts[j])) return [pts[i], pts[j]];
      }
    }
  }
  return null;
}

function packLine(vals: number[], toStart: boolean): number[] {
  const nz = vals.filter((x) => x > 0);
  const zeros = Array(vals.length - nz.length).fill(0);
  return toStart ? [...nz, ...zeros] : [...zeros, ...nz];
}

function applyGravity(grid: number[][], mode: GravityMode, rows: number, cols: number): number[][] {
  if (mode === 'none') return grid;
  const g = grid.map((r) => r.slice());

  const compactVert = (dir: 'down' | 'up' | 'center-v') => {
    const mid = Math.floor(rows / 2);
    for (let c = 1; c <= cols; c++) {
      if (dir === 'down' || dir === 'up') {
        const colVals = Array.from({ length: rows }, (_, i) => g[i + 1][c]);
        const packed = packLine(colVals, dir === 'up');
        for (let i = 0; i < rows; i++) g[i + 1][c] = packed[i];
      } else {
        const top = Array.from({ length: mid }, (_, i) => g[i + 1][c]);
        const bot = Array.from({ length: rows - mid }, (_, i) => g[mid + 1 + i][c]);
        const pTop = packLine(top, false);
        const pBot = packLine(bot, true);
        for (let i = 0; i < mid; i++) g[i + 1][c] = pTop[i];
        for (let i = 0; i < rows - mid; i++) g[mid + 1 + i][c] = pBot[i];
      }
    }
  };

  const compactHoriz = (dir: 'left' | 'right' | 'center-h' | 'split-h') => {
    const mid = Math.floor(cols / 2);
    for (let r = 1; r <= rows; r++) {
      if (dir === 'left' || dir === 'right') {
        const rowVals = Array.from({ length: cols }, (_, i) => g[r][i + 1]);
        const packed = packLine(rowVals, dir === 'left');
        for (let i = 0; i < cols; i++) g[r][i + 1] = packed[i];
      } else {
        const leftHalf = Array.from({ length: mid }, (_, i) => g[r][i + 1]);
        const rightHalf = Array.from({ length: cols - mid }, (_, i) => g[r][mid + 1 + i]);
        const pLeft = packLine(leftHalf, dir === 'split-h');
        const pRight = packLine(rightHalf, dir === 'center-h');
        for (let i = 0; i < mid; i++) g[r][i + 1] = pLeft[i];
        for (let i = 0; i < cols - mid; i++) g[r][mid + 1 + i] = pRight[i];
      }
    }
  };

  if (mode === 'down' || mode === 'up' || mode === 'center-v') compactVert(mode);
  else if (mode === 'left' || mode === 'right' || mode === 'center-h' || mode === 'split-h') compactHoriz(mode);
  else if (mode === 'diag-dl') {
    compactVert('down');
    compactHoriz('left');
  } else if (mode === 'diag-dr') {
    compactVert('down');
    compactHoriz('right');
  }
  return g;
}

function shuffleRemaining(grid: number[][], rngSeed: number): number[][] {
  const rng = createRng(rngSeed);
  const items: number[] = [];
  for (let r = 1; r < grid.length - 1; r++) {
    for (let c = 1; c < grid[0].length - 1; c++) {
      if (grid[r][c] > 0) items.push(grid[r][c]);
    }
  }
  const next = grid.map((row) => row.slice());
  for (let attempt = 0; attempt < 20; attempt++) {
    const shuffled = rng.shuffle(items);
    let idx = 0;
    for (let r = 1; r < next.length - 1; r++) {
      for (let c = 1; c < next[0].length - 1; c++) {
        if (next[r][c] > 0) next[r][c] = shuffled[idx++];
      }
    }
    if (items.length === 0 || findAnyPair(next)) return next;
  }
  return next;
}

export function PikachuGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, rows, cols, kinds, totalPairs, gravity = 'none' } = config;

  const initialGrid = useMemo(() => {
    const rng = createRng(seed);
    const vals: number[] = [];
    for (let i = 0; i < totalPairs; i++) {
      const kind = (i % kinds) + 1;
      vals.push(kind, kind);
    }
    const shuffled = rng.shuffle(vals);
    const grid = Array.from({ length: rows + 2 }, () => Array(cols + 2).fill(0));
    let k = 0;
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        grid[r][c] = shuffled[k++];
      }
    }
    return findAnyPair(grid) ? grid : shuffleRemaining(grid, seed + 999);
  }, [seed, rows, cols, kinds, totalPairs]);

  const [grid, setGrid] = useState<number[][]>(initialGrid);
  const [selected, setSelected] = useState<Point | null>(null);
  const [matchedPairs, setMatchedPairs] = useState(0);
  // Khong khoa thao tac khi tia noi hien thi: luu danh sach cac tia dang fade
  const [beams, setBeams] = useState<Array<{ id: number; path: Point[] }>>([]);
  const beamIdRef = useRef(1);

  useEffect(() => {
    setGrid(initialGrid);
    setSelected(null);
    setMatchedPairs(0);
    setBeams([]);
  }, [initialGrid]);

  useEffect(() => {
    onScoreChange(matchedPairs, matchedPairs / totalPairs);
    if (matchedPairs >= totalPairs && !disabled) {
      onFinish({ score: totalPairs });
    }
  }, [matchedPairs, totalPairs, disabled, onScoreChange, onFinish]);

  function handleCellPress(r: number, c: number) {
    if (disabled || grid[r][c] === 0) return;

    if (!selected) {
      setSelected({ r, c });
      return;
    }
    if (selected.r === r && selected.c === c) {
      setSelected(null);
      return;
    }

    const path = findConnectPath(grid, selected, { r, c });
    if (!path) {
      setSelected({ r, c });
      return;
    }

    const a = selected;
    const b = { r, c };
    setSelected(null);

    const id = beamIdRef.current++;
    setBeams((prev) => [...prev.slice(-4), { id, path }]);
    setTimeout(() => {
      setBeams((prev) => prev.filter((item) => item.id !== id));
    }, 170);

    // Cap nhat bang ngay lap tuc (0ms do tre), ap dung trong luc va tu dong dao neu het nuoc di
    let nextGrid = grid.map((row) => row.slice());
    nextGrid[a.r][a.c] = 0;
    nextGrid[b.r][b.c] = 0;
    if (gravity !== 'none') {
      nextGrid = applyGravity(nextGrid, gravity, rows, cols);
    }
    const remainingPairs = totalPairs - (matchedPairs + 1);
    if (remainingPairs > 0 && !findAnyPair(nextGrid)) {
      nextGrid = shuffleRemaining(nextGrid, seed + matchedPairs * 77 + 13);
      toast.info('Hết cặp nối — tự động đảo bảng!');
    }
    setGrid(nextGrid);
    setMatchedPairs((m) => m + 1);
  }

  const totalR = rows + 2;
  const totalC = cols + 2;

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-4 select-none">
      {/* Toolbar gon: chi hien thi tien do (da an nut Goi y, Dao bang va nhan che do) */}
      <div className="w-full max-w-[780px] flex items-center justify-between gap-2 text-xs">
        <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold">
          Đã nối:{' '}
          <strong className="font-mono text-emerald-300">
            {matchedPairs}/{totalPairs}
          </strong>{' '}
          cặp ({Math.round((matchedPairs / totalPairs) * 100)}%)
        </span>
      </div>

      {/* Classic Pikachu Board (soft dark slate theme, 4:5 aspect tiles matching pieces-sprite.png) */}
      <div className="w-full max-w-[760px] rounded-2xl bg-[#0e1726] border border-slate-700/70 shadow-2xl p-0.5 sm:p-2">
        <div className="relative w-full">
          {beams.length > 0 && (
            <svg
              viewBox={`0 0 ${totalC * 80} ${totalR * 100}`}
              className="absolute inset-0 w-full h-full pointer-events-none z-30"
              preserveAspectRatio="none"
            >
              {beams.map((beam) => {
                const pts = beam.path.map((p) => `${p.c * 80 + 40},${p.r * 100 + 50}`).join(' ');
                return (
                  <g key={beam.id}>
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.4"
                      points={pts}
                    />
                    <polyline
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={pts}
                    />
                  </g>
                );
              })}
            </svg>
          )}

          <div
            className="grid w-full"
            style={{
              gridTemplateColumns: `repeat(${totalC}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: totalR }, (_, r) =>
              Array.from({ length: totalC }, (_, c) => {
                const isBorder = r === 0 || r === totalR - 1 || c === 0 || c === totalC - 1;
                const val = isBorder ? 0 : (grid[r]?.[c] ?? 0);
                const isSel = selected?.r === r && selected?.c === c;

                if (val === 0) {
                  return <div key={`${r}-${c}`} className="aspect-[4/5]" />;
                }

                const title = PIKACHU_NAMES[(val - 1) % PIKACHU_NAMES.length];

                return (
                  <div key={`${r}-${c}`} className="aspect-[4/5] p-[1px] sm:p-[2px]">
                    <button
                      type="button"
                      disabled={disabled}
                      title={title}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handleCellPress(r, c);
                      }}
                      className={`w-full h-full rounded-[5px] sm:rounded-[7px] overflow-hidden touch-manipulation cursor-pointer bg-slate-800 border transition-transform duration-75 ${
                        isSel
                          ? 'border-amber-400 ring-2 ring-amber-400 scale-[0.93] brightness-110 z-20 relative shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                          : 'border-slate-700/80 hover:border-cyan-400/60 active:scale-95'
                      }`}
                    >
                      <PikachuSprite kind={val} />
                    </button>
                  </div>
                );
              }),
            )}
          </div>
        </div>
      </div>

      {matchedPairs >= totalPairs && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Xuất sắc! Đã nối hết toàn bộ bảng!
        </div>
      )}
    </div>
  );
}

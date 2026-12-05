import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Droplets, RotateCw, Sparkles } from 'lucide-react';
import { createRng, type SeededRng } from '../shared/rng';

interface PipeConnectConfig {
  seed: number;
  levels: number;
  gridSize: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

interface Props {
  config: PipeConnectConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

// Bitmask cac cong mo: North=1, East=2, South=4, West=8
const N = 1;
const E = 2;
const S = 4;
const W = 8;

interface PipeTile {
  baseMask: number;
  rotSteps: number; // Tang dan de hieu ung CSS rotate(+90deg) khong bi quay nguoc
  locked?: boolean;
}

interface PipeLevel {
  size: number;
  sourceRow: number;
  sinkRow: number;
  tiles: PipeTile[][];
}

function rotateMaskOnce(m: number): number {
  return ((m & N) ? E : 0) | ((m & E) ? S : 0) | ((m & S) ? W : 0) | ((m & W) ? N : 0);
}

function getEffectiveMask(tile: PipeTile): number {
  let m = tile.baseMask;
  const steps = ((tile.rotSteps % 4) + 4) % 4;
  for (let i = 0; i < steps; i++) m = rotateMaskOnce(m);
  return m;
}

function isStraightMask(m: number): boolean {
  return m === (N | S) || m === (E | W);
}

function carvePath(rng: SeededRng, size: number, sr: number, tr: number): Array<[number, number]> {
  // Randomized DFS tim duong uon luon tu (sr, 0) den (tr, size - 1)
  const vis = Array.from({ length: size }, () => Array(size).fill(false));
  const path: Array<[number, number]> = [];

  function dfs(r: number, c: number): boolean {
    vis[r][c] = true;
    path.push([r, c]);
    if (r === tr && c === size - 1) return true;

    const dirs: Array<[number, number]> = [
      [-1, 0],
      [1, 0],
      [0, 1],
      [0, -1],
    ];
    rng.shuffle(dirs);
    // Uu tien nhe ve phia phai de tranh duong di qua toi tan cung bi ket
    dirs.sort((a, b) => {
      const bonusA = a[1] === 1 && rng.next() < 0.35 ? -1 : 0;
      const bonusB = b[1] === 1 && rng.next() < 0.35 ? -1 : 0;
      return bonusA - bonusB;
    });

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size || vis[nr][nc]) continue;
      if (dfs(nr, nc)) return true;
    }
    path.pop();
    return false;
  }

  dfs(sr, 0);
  return path;
}

function dirBit(r1: number, c1: number, r2: number, c2: number): number {
  if (r2 === r1 - 1) return N;
  if (c2 === c1 + 1) return E;
  if (r2 === r1 + 1) return S;
  return W;
}

function generatePipeLevel(
  rng: SeededRng,
  size: number,
  difficulty: string,
): PipeLevel {
  const sourceRow = rng.int(0, size);
  const sinkRow = rng.int(0, size);
  const path = carvePath(rng, size, sourceRow, sinkRow);

  const masks = Array.from({ length: size }, () => Array(size).fill(0));
  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i];
    let m = 0;
    if (i === 0) {
      m |= W; // Noi voi van nguon ben trai
    } else {
      const [pr, pc] = path[i - 1];
      m |= dirBit(r, c, pr, pc);
    }
    if (i === path.length - 1) {
      m |= E; // Noi voi be chua ben phai
    } else {
      const [nr, nc] = path[i + 1];
      m |= dirBit(r, c, nr, nc);
    }

    // Them nhanh gia (chu T) o do kho trung binh/kho de danh lua nhe
    if (
      (difficulty === 'hard' || difficulty === 'extreme') &&
      i > 0 &&
      i < path.length - 1 &&
      rng.next() < 0.25
    ) {
      const candidates = [N, E, S, W].filter((b) => (m & b) === 0);
      if (candidates.length > 0) m |= rng.pick(candidates);
    }
    masks[r][c] = m;
  }

  // Dien cac o con lai bang ong gia hoac o chan (o do kho cao)
  const decoyShapes = [N | S, N | E, E | S, N | E | S];
  const tiles: PipeTile[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      let base = masks[r][c];
      if (base === 0) {
        const blockChance = difficulty === 'hard' ? 0.2 : difficulty === 'extreme' ? 0.3 : 0.08;
        base = rng.next() < blockChance ? 0 : rng.pick(decoyShapes);
      }
      let extraRot = 0;
      if (base !== 0) {
        extraRot = isStraightMask(base) ? (rng.next() < 0.7 ? 1 : 0) : rng.int(1, 4);
      }
      return { baseMask: base, rotSteps: extraRot };
    }),
  );

  // Dam bao van ban dau chua thong ngay lap tuc
  if (traceWater(tiles, size, sourceRow, sinkRow).connected) {
    const t = tiles[sourceRow][0];
    t.rotSteps += isStraightMask(t.baseMask) ? 1 : 2;
  }

  return { size, sourceRow, sinkRow, tiles };
}

function traceWater(
  tiles: PipeTile[][],
  size: number,
  sourceRow: number,
  sinkRow: number,
): { wet: Set<string>; connected: boolean } {
  const wet = new Set<string>();
  const startTile = tiles[sourceRow]?.[0];
  if (!startTile) return { wet, connected: false };

  const startMask = getEffectiveMask(startTile);
  // O nguon phai mo cong West (8) de don nuoc tu van ben trai
  if ((startMask & W) === 0) return { wet, connected: false };

  const q: Array<[number, number]> = [[sourceRow, 0]];
  wet.add(`${sourceRow},0`);

  let head = 0;
  while (head < q.length) {
    const [r, c] = q[head++];
    const m = getEffectiveMask(tiles[r][c]);
    const checks: Array<[number, number, number, number]> = [
      [N, S, r - 1, c],
      [E, W, r, c + 1],
      [S, N, r + 1, c],
      [W, E, r, c - 1],
    ];
    for (const [outBit, inBit, nr, nc] of checks) {
      if ((m & outBit) === 0) continue;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const key = `${nr},${nc}`;
      if (wet.has(key)) continue;
      const nm = getEffectiveMask(tiles[nr][nc]);
      if ((nm & inBit) !== 0) {
        wet.add(key);
        q.push([nr, nc]);
      }
    }
  }

  const sinkReached =
    wet.has(`${sinkRow},${size - 1}`) &&
    (getEffectiveMask(tiles[sinkRow][size - 1]) & E) !== 0;

  return { wet, connected: sinkReached };
}

function PipeSvg({
  baseMask,
  isWet,
  isSource,
  isSink,
}: {
  baseMask: number;
  isWet: boolean;
  isSource?: boolean;
  isSink?: boolean;
}) {
  if (baseMask === 0) {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <rect x="16" y="16" width="68" height="68" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="4" />
        <line x1="34" y1="34" x2="66" y2="66" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
        <line x1="66" y1="34" x2="34" y2="66" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
      </svg>
    );
  }

  const arms: Array<[number, number]> = [];
  if (baseMask & N) arms.push([50, 0]);
  if (baseMask & E) arms.push([100, 50]);
  if (baseMask & S) arms.push([50, 100]);
  if (baseMask & W) arms.push([0, 50]);

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      {/* Outer metallic pipe casing */}
      {arms.map(([x, y], idx) => (
        <line
          key={`out-${idx}`}
          x1="50"
          y1="50"
          x2={x}
          y2={y}
          stroke={isWet ? '#0891b2' : '#475569'}
          strokeWidth="36"
          strokeLinecap="butt"
        />
      ))}
      <circle cx="50" cy="50" r="18" fill={isWet ? '#0891b2' : '#475569'} />

      {/* Inner pipe channel */}
      {arms.map(([x, y], idx) => (
        <line
          key={`in-${idx}`}
          x1="50"
          y1="50"
          x2={x}
          y2={y}
          stroke={isWet ? '#22d3ee' : '#1e293b'}
          strokeWidth="20"
          strokeLinecap="butt"
        />
      ))}
      <circle cx="50" cy="50" r="10" fill={isWet ? '#22d3ee' : '#1e293b'} />

      {/* Flowing water current highlight */}
      {isWet &&
        arms.map(([x, y], idx) => (
          <line
            key={`flow-${idx}`}
            x1="50"
            y1="50"
            x2={x}
            y2={y}
            stroke="#ecfeff"
            strokeWidth="7"
            strokeDasharray="10 12"
            strokeLinecap="round"
            className="animate-pipe-flow"
          />
        ))}

      {/* Metallic end flanges */}
      {arms.map(([x, y], idx) => {
        const horiz = x !== 50;
        return horiz ? (
          <rect
            key={`fl-${idx}`}
            x={x === 0 ? 0 : 90}
            y="26"
            width="10"
            height="48"
            rx="3"
            fill={isWet ? '#38bdf8' : isSource || isSink ? '#94a3b8' : '#64748b'}
          />
        ) : (
          <rect
            key={`fl-${idx}`}
            x="26"
            y={y === 0 ? 0 : 90}
            width="48"
            height="10"
            rx="3"
            fill={isWet ? '#38bdf8' : isSource || isSink ? '#94a3b8' : '#64748b'}
          />
        );
      })}
    </svg>
  );
}

export function PipeConnectGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, levels: totalLevels = 3, gridSize = 5, difficulty = 'medium' } = config;

  const levels = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: totalLevels }, () => generatePipeLevel(rng, gridSize, difficulty));
  }, [seed, totalLevels, gridSize, difficulty]);

  const [levelIdx, setLevelIdx] = useState(0);
  const currentLevel = levels[levelIdx] ?? levels[0];
  const [tiles, setTiles] = useState<PipeTile[][]>(() =>
    currentLevel.tiles.map((row) => row.map((t) => ({ ...t }))),
  );

  const finishedRef = useRef(false);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    setLevelIdx(0);
    setTiles(levels[0].tiles.map((row) => row.map((t) => ({ ...t }))));
    finishedRef.current = false;
  }, [levels]);

  const flow = useMemo(
    () => traceWater(tiles, currentLevel.size, currentLevel.sourceRow, currentLevel.sinkRow),
    [tiles, currentLevel.size, currentLevel.sourceRow, currentLevel.sinkRow],
  );

  const completedCount = levelIdx + (flow.connected ? 1 : 0);
  const wonAll = completedCount >= totalLevels && flow.connected;

  useEffect(() => {
    const wetRatio = flow.wet.size / Math.max(1, currentLevel.size * 1.5);
    const prog = Math.min(1, (levelIdx + Math.min(0.95, wetRatio)) / Math.max(1, totalLevels));
    onScoreRef.current(Math.min(totalLevels, completedCount), flow.connected && wonAll ? 1 : prog);

    if (wonAll && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      onFinishRef.current({ score: totalLevels });
    }
  }, [completedCount, flow.wet.size, flow.connected, levelIdx, currentLevel.size, totalLevels, wonAll, disabled]);

  useEffect(() => {
    if (!flow.connected || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      const nxt = levelIdx + 1;
      setLevelIdx(nxt);
      setTiles(levels[nxt].tiles.map((row) => row.map((t) => ({ ...t }))));
    }, 620);
    return () => window.clearTimeout(id);
  }, [flow.connected, levelIdx, totalLevels, levels]);

  const rotateCell = useCallback(
    (r: number, c: number) => {
      if (disabled || flow.connected || finishedRef.current) return;
      setTiles((prev) => {
        const tile = prev[r]?.[c];
        if (!tile || tile.baseMask === 0) return prev;
        return prev.map((row, ri) =>
          ri === r
            ? row.map((item, ci) => (ci === c ? { ...item, rotSteps: item.rotSteps + 1 } : item))
            : row,
        );
      });
    },
    [disabled, flow.connected],
  );

  return (
    <div className="flex flex-col items-center gap-3.5 p-2 sm:p-5 select-none">
      {/* HUD */}
      <div className="w-full max-w-[480px] flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 text-xs shadow-lg">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
            <Droplets className="w-4 h-4 text-cyan-300" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Dẫn nước về bể</div>
            <div className="font-mono text-sm font-extrabold text-white">
              Màn <span className="text-cyan-300">{Math.min(levelIdx + 1, totalLevels)}</span>/{totalLevels}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-semibold flex items-center gap-1">
            <RotateCw className="w-3 h-3" /> Chạm ống để xoay 90°
          </span>
        </div>
      </div>

      {/* Board + Source/Sink End Caps aligned strictly row-for-row */}
      <div className="relative w-full max-w-[490px] flex items-stretch gap-1 sm:gap-1.5">
        {/* Left Source Valve Column */}
        <div
          className="w-7 sm:w-10 self-stretch py-2 grid gap-1 shrink-0"
          style={{
            gridTemplateRows: `repeat(${currentLevel.size}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: currentLevel.size }, (_, r) => (
            <div key={r} className="flex items-center justify-end">
              {r === currentLevel.sourceRow && (
                <div className="w-full h-8 sm:h-9 rounded-l-xl bg-gradient-to-r from-cyan-600 to-cyan-400 border border-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.75)] flex items-center justify-center relative">
                  <Droplets className="w-4 h-4 text-slate-950 animate-pulse" />
                  <span className="absolute -right-1 w-2 h-5 bg-cyan-300 rounded-r-sm" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Pipe Grid */}
        <div className="relative flex-1 aspect-square rounded-3xl p-2 bg-gradient-to-b from-[#131d33] to-[#090f1d] border-2 border-slate-700/80 shadow-[0_24px_55px_rgba(0,0,0,0.65)] overflow-hidden">
          <div
            className="w-full h-full grid gap-1"
            style={{
              gridTemplateColumns: `repeat(${currentLevel.size}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${currentLevel.size}, minmax(0, 1fr))`,
            }}
          >
            {tiles.map((row, r) =>
              row.map((tile, c) => {
                const isWet = flow.wet.has(`${r},${c}`);
                const isBlocked = tile.baseMask === 0;
                const isSourceCell = r === currentLevel.sourceRow && c === 0;
                const isSinkCell = r === currentLevel.sinkRow && c === currentLevel.size - 1;

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={disabled || flow.connected || isBlocked}
                    onPointerDown={(e) => {
                      if (disabled || flow.connected || isBlocked) return;
                      e.preventDefault();
                      rotateCell(r, c);
                    }}
                    className={`relative rounded-xl overflow-hidden transition-colors duration-150 touch-manipulation ${
                      isBlocked
                        ? 'bg-slate-900/90 border border-slate-800 cursor-default'
                        : isWet
                          ? 'bg-cyan-950/60 border border-cyan-400/60 cursor-pointer shadow-[inset_0_0_14px_rgba(34,211,238,0.28)]'
                          : isSourceCell
                            ? 'bg-slate-800/90 hover:bg-slate-800 border-2 border-cyan-500/60 cursor-pointer'
                            : isSinkCell
                              ? 'bg-slate-800/90 hover:bg-slate-800 border-2 border-emerald-500/60 cursor-pointer'
                              : 'bg-slate-800/75 hover:bg-slate-800 border border-slate-700/70 cursor-pointer'
                    }`}
                  >
                    <div
                      className="w-full h-full transition-transform duration-200 ease-out"
                      style={{ transform: `rotate(${tile.rotSteps * 90}deg)` }}
                    >
                      <PipeSvg
                        baseMask={tile.baseMask}
                        isWet={isWet}
                        isSource={isSourceCell}
                        isSink={isSinkCell}
                      />
                    </div>
                    {isSourceCell && (
                      <span
                        className={`absolute top-0.5 left-0.5 px-1 rounded bg-cyan-500/25 text-[8px] font-extrabold text-cyan-200 pointer-events-none ${
                          currentLevel.size >= 6 ? 'hidden sm:inline' : ''
                        }`}
                      >
                        VÀO →
                      </span>
                    )}
                    {isSinkCell && (
                      <span
                        className={`absolute bottom-0.5 right-0.5 px-1 rounded bg-emerald-500/25 text-[8px] font-extrabold text-emerald-200 pointer-events-none ${
                          currentLevel.size >= 6 ? 'hidden sm:inline' : ''
                        }`}
                      >
                        → RA
                      </span>
                    )}
                  </button>
                );
              }),
            )}
          </div>

          {flow.connected && !wonAll && (
            <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center pointer-events-none animate-pop z-20">
              <div className="px-4 py-2 rounded-2xl bg-cyan-400 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Thông mạch nước màn {levelIdx + 1}!
              </div>
            </div>
          )}
        </div>

        {/* Right Sink Tank Column */}
        <div
          className="w-7 sm:w-10 self-stretch py-2 grid gap-1 shrink-0"
          style={{
            gridTemplateRows: `repeat(${currentLevel.size}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: currentLevel.size }, (_, r) => (
            <div key={r} className="flex items-center justify-start">
              {r === currentLevel.sinkRow && (
                <div
                  className={`w-full h-8 sm:h-9 rounded-r-xl border transition-all duration-300 flex items-center justify-center relative ${
                    flow.connected
                      ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 border-emerald-200 shadow-[0_0_20px_rgba(52,211,153,0.85)]'
                      : 'bg-slate-800 border-emerald-500/60'
                  }`}
                >
                  <span
                    className={`absolute -left-1 w-2 h-5 rounded-l-sm ${
                      flow.connected ? 'bg-cyan-400' : 'bg-slate-600'
                    }`}
                  />
                  <Droplets
                    className={`w-4 h-4 ${flow.connected ? 'text-slate-950 animate-bounce' : 'text-emerald-400'}`}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Chạm vào các đoạn ống để xoay 90°, dẫn dòng nước xanh từ van <strong>VÀO</strong> bên trái sang bể <strong>RA</strong> bên phải.
      </p>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Đã nối thông tất cả các đường ống nước!
        </div>
      )}
    </div>
  );
}

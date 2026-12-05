import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';

interface UnblockConfig {
  seed: number;
  levels: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

interface Props {
  config: UnblockConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

type RawBlock = [number, number, number, 'h' | 'v', number?]; // [r, c, len, dir, isTarget?]

// 16 man 6x6 da kiem chung giai duoc bang BFS (tier 1: 5-6 buoc, tier 2: 7-10 buoc, tier 3: 11-19 buoc)
const UNBLOCK_BANK: Array<{ tier: number; blocks: RawBlock[] }> = [
  { tier: 1, blocks: [[2,0,2,'h',1],[2,3,2,'v'],[0,1,2,'h'],[3,2,2,'v'],[1,3,3,'h'],[3,4,2,'h'],[1,2,2,'v'],[4,3,2,'h']] },
  { tier: 1, blocks: [[2,1,2,'h',1],[4,2,3,'h'],[4,5,2,'v'],[1,3,2,'v'],[3,0,3,'h'],[0,4,2,'h'],[0,0,2,'h'],[2,5,2,'v'],[5,0,2,'h']] },
  { tier: 1, blocks: [[2,0,2,'h',1],[1,4,2,'v'],[0,1,2,'v'],[0,3,2,'h'],[4,4,2,'v'],[3,3,2,'h'],[4,1,2,'h'],[3,0,2,'h'],[2,2,2,'v'],[0,5,2,'v']] },
  { tier: 1, blocks: [[2,0,2,'h',1],[2,3,2,'v'],[1,5,2,'v'],[3,2,2,'v'],[0,4,3,'v'],[4,4,2,'h'],[4,0,2,'v'],[0,0,2,'h']] },
  { tier: 1, blocks: [[2,1,2,'h',1],[4,2,2,'h'],[5,2,2,'h'],[0,4,2,'v'],[0,1,3,'h'],[1,3,3,'v'],[5,0,2,'h'],[4,5,2,'v'],[4,4,2,'v']] },
  { tier: 2, blocks: [[2,1,2,'h',1],[1,0,2,'v'],[5,3,2,'h'],[2,4,3,'v'],[3,1,2,'v'],[4,2,2,'v'],[3,2,2,'h'],[0,4,2,'h'],[2,5,2,'v'],[4,0,2,'v'],[1,4,2,'h']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[3,5,2,'v'],[1,2,2,'h'],[4,1,2,'v'],[0,1,2,'v'],[4,3,2,'h'],[4,2,2,'v'],[3,1,2,'h'],[0,4,3,'v'],[0,0,2,'v']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[3,3,2,'h'],[0,5,3,'v'],[4,3,3,'h'],[0,4,3,'v'],[0,3,3,'v'],[0,2,2,'v'],[5,4,2,'h']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[2,4,2,'v'],[1,2,3,'h'],[3,1,2,'h'],[0,3,2,'h'],[5,3,2,'h'],[1,5,2,'v'],[4,0,3,'h'],[5,0,2,'h'],[4,3,2,'h'],[0,1,2,'v']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[0,0,2,'v'],[1,2,2,'v'],[3,2,2,'h'],[2,4,2,'v'],[4,3,2,'h'],[0,1,3,'h'],[4,1,2,'h'],[0,5,2,'v'],[3,0,2,'v'],[5,3,2,'h']] },
  { tier: 2, blocks: [[2,0,2,'h',1],[4,2,3,'h'],[3,5,2,'v'],[5,2,2,'h'],[2,3,2,'v'],[0,1,3,'h'],[0,4,2,'h'],[2,2,2,'v'],[3,1,2,'v'],[3,0,3,'v'],[5,4,2,'h']] },
  { tier: 3, blocks: [[2,1,2,'h',1],[3,3,2,'h'],[5,3,2,'h'],[4,1,3,'h'],[3,5,2,'v'],[1,4,2,'v'],[0,2,3,'h'],[1,3,2,'v'],[5,0,2,'h'],[3,0,2,'v'],[3,1,2,'h'],[0,1,2,'v']] },
  { tier: 3, blocks: [[2,1,2,'h',1],[3,4,2,'h'],[3,1,2,'h'],[4,0,2,'h'],[5,0,2,'h'],[1,1,3,'h'],[0,4,2,'h'],[2,3,2,'v'],[5,2,2,'h'],[0,0,2,'v'],[2,0,2,'v'],[1,5,2,'v'],[4,2,3,'h']] },
  { tier: 3, blocks: [[2,1,2,'h',1],[1,3,3,'v'],[4,0,2,'v'],[4,2,2,'h'],[0,0,2,'v'],[4,1,2,'v'],[0,2,2,'v'],[5,2,3,'h'],[0,5,3,'v'],[3,4,2,'h']] },
  { tier: 3, blocks: [[2,1,2,'h',1],[3,3,2,'v'],[1,3,2,'v'],[3,0,2,'h'],[1,5,2,'v'],[4,2,2,'v'],[0,2,2,'h'],[0,0,2,'h'],[3,4,2,'h'],[5,3,3,'h'],[4,4,2,'h'],[1,0,2,'v'],[1,4,2,'v']] },
  { tier: 3, blocks: [[2,0,2,'h',1],[3,3,2,'v'],[5,3,3,'h'],[1,2,2,'v'],[1,4,2,'v'],[0,5,3,'v'],[3,0,2,'h'],[4,1,2,'v'],[3,2,2,'v'],[0,1,2,'h'],[0,0,2,'v'],[4,4,2,'h'],[3,4,2,'h']] },
];

interface BlockItem {
  id: number;
  r: number;
  c: number;
  len: number;
  dir: 'h' | 'v';
  isTarget: boolean;
}

function parseBlocks(raw: RawBlock[]): BlockItem[] {
  return raw.map(([r, c, len, dir, tgt], id) => ({
    id,
    r,
    c,
    len,
    dir,
    isTarget: !!tgt,
  }));
}

function getBounds(blocks: BlockItem[], idx: number): { min: number; max: number } {
  const b = blocks[idx];
  const grid = Array.from({ length: 6 }, () => Array(6).fill(-1));
  blocks.forEach((o, oi) => {
    if (oi === idx) return;
    for (let k = 0; k < o.len; k++) {
      const rr = o.dir === 'h' ? o.r : o.r + k;
      const cc = o.dir === 'h' ? o.c + k : o.c;
      grid[rr][cc] = oi;
    }
  });
  const start = b.dir === 'h' ? b.c : b.r;
  let min = start;
  while (min > 0) {
    const checkR = b.dir === 'h' ? b.r : min - 1;
    const checkC = b.dir === 'h' ? min - 1 : b.c;
    if (grid[checkR][checkC] !== -1) break;
    min--;
  }
  let max = start;
  while (max + b.len < 6) {
    const checkR = b.dir === 'h' ? b.r : max + b.len;
    const checkC = b.dir === 'h' ? max + b.len : b.c;
    if (grid[checkR][checkC] !== -1) break;
    max++;
  }
  return { min, max };
}

export function UnblockMeGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, levels: totalLevels, difficulty = 'medium' } = config;

  const selectedLevels = useMemo(() => {
    const rng = createRng(seed);
    const pool =
      difficulty === 'easy'
        ? UNBLOCK_BANK.filter((x) => x.tier === 1)
        : difficulty === 'normal'
          ? UNBLOCK_BANK.filter((x) => x.tier <= 2)
          : difficulty === 'hard' || difficulty === 'extreme'
            ? UNBLOCK_BANK.filter((x) => x.tier >= 2)
            : UNBLOCK_BANK;
    const shuffled = rng.shuffle(pool);
    const out: RawBlock[][] = [];
    for (let i = 0; i < totalLevels; i++) {
      out.push(shuffled[i % shuffled.length].blocks);
    }
    return out;
  }, [seed, totalLevels, difficulty]);

  const [levelIdx, setLevelIdx] = useState(0);
  const [blocks, setBlocks] = useState<BlockItem[]>(() => parseBlocks(selectedLevels[0]));
  const [moves, setMoves] = useState(0);

  const boardRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{
    idx: number;
    startClient: number;
    startPos: number;
    curPos: number;
    min: number;
    max: number;
    cellPx: number;
  } | null>(null);

  useEffect(() => {
    setLevelIdx(0);
    setBlocks(parseBlocks(selectedLevels[0]));
    setMoves(0);
    setDrag(null);
  }, [selectedLevels]);

  const targetBlock = blocks[0];
  const levelSolved = targetBlock?.isTarget && targetBlock.c === 4;
  const clearedCount = levelIdx + (levelSolved ? 1 : 0);
  const wonAll = clearedCount >= totalLevels && levelSolved;

  useEffect(() => {
    const partial = targetBlock ? targetBlock.c / 4 : 0;
    const prog = Math.min(1, (levelIdx + partial) / Math.max(1, totalLevels));
    onScoreChange(Math.min(totalLevels, clearedCount), prog);
    if (wonAll && !disabled) {
      onFinish({ score: totalLevels });
    }
  }, [clearedCount, levelIdx, targetBlock, totalLevels, wonAll, disabled, onScoreChange, onFinish]);

  useEffect(() => {
    if (!levelSolved || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      const nextIdx = levelIdx + 1;
      setLevelIdx(nextIdx);
      setBlocks(parseBlocks(selectedLevels[nextIdx]));
      setMoves(0);
      setDrag(null);
    }, 380);
    return () => clearTimeout(id);
  }, [levelSolved, levelIdx, totalLevels, selectedLevels]);

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const b = blocks[drag.idx];
      const clientCoord = b.dir === 'h' ? e.clientX : e.clientY;
      const deltaCells = (clientCoord - drag.startClient) / drag.cellPx;
      const clamped = Math.max(drag.min, Math.min(drag.max, drag.startPos + deltaCells));
      setDrag((prev) => (prev ? { ...prev, curPos: clamped } : null));
    };
    const onUp = () => {
      const snapped = Math.round(drag.curPos);
      if (snapped !== drag.startPos) {
        setBlocks((prev) =>
          prev.map((b, i) =>
            i === drag.idx ? (b.dir === 'h' ? { ...b, c: snapped } : { ...b, r: snapped }) : b,
          ),
        );
        setMoves((m) => m + 1);
      }
      setDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drag, blocks]);

  return (
    <div className="flex flex-col items-center gap-4 p-3 sm:p-5 select-none">
      {/* Toolbar */}
      <div className="w-full max-w-[440px] flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-semibold text-slate-200">
            Màn:{' '}
            <strong className="font-mono text-cyan-300">
              {Math.min(levelIdx + 1, totalLevels)}/{totalLevels}
            </strong>
          </span>
          <span className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-slate-400">
            {moves} bước
          </span>
        </div>

        <button
          type="button"
          disabled={disabled || levelSolved}
          onClick={() => {
            setBlocks(parseBlocks(selectedLevels[levelIdx]));
            setMoves(0);
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Chơi lại màn
        </button>
      </div>

      {/* 6x6 Realistic Carved Wood Board with Exit Chute on Row 2 */}
      <div className="relative w-full max-w-[400px] pr-5">
        <div
          ref={boardRef}
          className="relative w-full aspect-square rounded-[20px] p-1.5 touch-none shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
          style={{
            background: 'linear-gradient(145deg, #6e3b1b 0%, #4a240e 55%, #311607 100%)',
            boxShadow:
              '0 18px 40px rgba(0,0,0,0.7), inset 0 2px 2px rgba(255,215,170,0.35), inset 0 -4px 6px rgba(20,8,2,0.8)',
          }}
        >
          {/* Inner Recessed Wood Well */}
          <div
            className="relative w-full h-full rounded-[13px] overflow-visible"
            style={{
              background: 'linear-gradient(180deg, #24130a 0%, #1c0e07 100%)',
              boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.85), inset 0 0 0 2px rgba(90,48,22,0.7)',
            }}
          >
            {/* Exit Gate Cutout on row 2 (top: 33.33% .. 50%) */}
            <div
              className="absolute -right-[22px] w-[26px] rounded-r-xl flex items-center justify-center z-20"
              style={{
                top: '33.333%',
                height: '16.666%',
                background: 'linear-gradient(90deg, #1c0e07 0%, #3b2010 45%, #10b98133 100%)',
                boxShadow: 'inset 0 3px 5px rgba(0,0,0,0.7), 0 0 12px rgba(52,211,153,0.25)',
                borderTop: '2px solid #784220',
                borderBottom: '2px solid #784220',
                borderRight: '2px dashed rgba(52,211,153,0.7)',
              }}
            >
              <ArrowRight className="w-4 h-4 text-emerald-300 animate-pulse" />
            </div>

            {/* Subtle 6x6 Recessed Plank Tiles */}
            <div className="absolute inset-1.5 grid grid-cols-6 grid-rows-6 gap-1 pointer-events-none">
              {Array.from({ length: 36 }, (_, i) => (
                <div
                  key={i}
                  className="rounded-md"
                  style={{
                    background: 'linear-gradient(145deg, #2b180e 0%, #211109 100%)',
                    boxShadow: 'inset 0 1px 1px rgba(255,200,140,0.04), inset 0 -1px 2px rgba(0,0,0,0.6)',
                  }}
                />
              ))}
            </div>

            {/* Sliding 3D Wood Blocks */}
            <div className="absolute inset-1.5">
              {blocks.map((b, idx) => {
                const isDragging = drag?.idx === idx;
                const r = isDragging && b.dir === 'v' ? drag.curPos : b.r;
                const c = isDragging && b.dir === 'h' ? drag.curPos : b.c;
                const topPct = (r / 6) * 100;
                const leftPct = (c / 6) * 100;
                const widthPct = ((b.dir === 'h' ? b.len : 1) / 6) * 100;
                const heightPct = ((b.dir === 'v' ? b.len : 1) / 6) * 100;

                // Wood grain SVG pattern inline
                const grainSvg = b.isTarget
                  ? encodeURIComponent(
                      `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><path d="M0 10 Q20 6 40 10 T80 10 M0 24 Q25 28 50 23 T80 25 M0 35 Q20 32 45 36 T80 34" fill="none" stroke="rgba(90,10,10,0.22)" stroke-width="1.5"/></svg>`,
                    )
                  : b.dir === 'h'
                    ? encodeURIComponent(
                        `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="40"><path d="M0 8 Q25 4 50 9 T90 8 M0 19 Q30 23 60 18 T90 20 M0 31 Q22 27 48 32 T90 30" fill="none" stroke="rgba(92,42,8,0.22)" stroke-width="1.4"/></svg>`,
                      )
                    : encodeURIComponent(
                        `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="90"><path d="M8 0 Q4 25 9 50 T8 90 M19 0 Q23 30 18 60 T20 90 M31 0 Q27 22 32 48 T30 90" fill="none" stroke="rgba(92,42,8,0.22)" stroke-width="1.4"/></svg>`,
                      );

                return (
                  <div
                    key={b.id}
                    onPointerDown={(e) => {
                      if (disabled || levelSolved) return;
                      e.preventDefault();
                      const rect = boardRef.current?.getBoundingClientRect();
                      const cellPx = rect ? rect.width / 6 : 60;
                      const { min, max } = getBounds(blocks, idx);
                      const startPos = b.dir === 'h' ? b.c : b.r;
                      setDrag({
                        idx,
                        startClient: b.dir === 'h' ? e.clientX : e.clientY,
                        startPos,
                        curPos: startPos,
                        min,
                        max,
                        cellPx,
                      });
                    }}
                    style={{
                      top: `${topPct}%`,
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                      height: `${heightPct}%`,
                      transition: isDragging ? 'none' : 'top 110ms ease-out, left 110ms ease-out',
                    }}
                    className={`absolute p-[3px] touch-none cursor-grab active:cursor-grabbing ${
                      isDragging ? 'z-30' : 'z-10'
                    }`}
                  >
                    <div
                      className={`relative w-full h-full rounded-[10px] flex items-center justify-center overflow-hidden transition-transform ${
                        isDragging ? 'scale-[1.03]' : ''
                      }`}
                      style={{
                        backgroundImage: b.isTarget
                          ? `url("data:image/svg+xml,${grainSvg}"), linear-gradient(155deg, #f87171 0%, #dc2626 42%, #991b1b 100%)`
                          : b.len === 3
                            ? `url("data:image/svg+xml,${grainSvg}"), linear-gradient(155deg, #d89b56 0%, #ad692b 48%, #7c4213 100%)`
                            : `url("data:image/svg+xml,${grainSvg}"), linear-gradient(155deg, #ebb876 0%, #c68341 48%, #93541d 100%)`,
                        boxShadow: isDragging
                          ? '0 10px 22px rgba(0,0,0,0.75), inset 0 2px 2px rgba(255,245,225,0.65), inset 0 -3px 3px rgba(45,18,4,0.7), 0 0 0 2px rgba(34,211,238,0.85)'
                          : '0 4px 8px rgba(0,0,0,0.6), inset 0 2px 1px rgba(255,245,225,0.5), inset 0 -3px 3px rgba(45,18,4,0.65), inset 0 0 0 1px rgba(60,25,6,0.65)',
                      }}
                    >
                      {/* Noi bat duong ranh khac go nhe o hai dau thanh go */}
                      <div
                        className="absolute inset-[3px] rounded-[7px] pointer-events-none"
                        style={{
                          border: b.isTarget
                            ? '1px solid rgba(254,202,202,0.28)'
                            : '1px solid rgba(255,235,200,0.22)',
                        }}
                      />

                      {b.isTarget ? (
                        <div className="flex items-center gap-1.5 text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                          <span className="w-2 h-2 rounded-full bg-amber-200/80" />
                          <ArrowRight className="w-5 h-5 stroke-[2.8]" />
                        </div>
                      ) : (
                        <div
                          className={`flex ${b.dir === 'h' ? 'flex-row gap-1' : 'flex-col gap-1'} opacity-30 pointer-events-none`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#3a1a06] shadow-[0_1px_0_rgba(255,220,175,0.45)]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#3a1a06] shadow-[0_1px_0_rgba(255,220,175,0.45)]" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Kéo trượt các khối gỗ ngang/dọc để mở đường cho khối màu đỏ thoát ra cửa mũi tên bên phải.
      </p>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Đã giải thoát toàn bộ màn Unblock Me!
        </div>
      )}
    </div>
  );
}

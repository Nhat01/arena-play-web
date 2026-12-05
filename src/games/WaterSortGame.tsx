import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, RotateCcw, Sparkles } from 'lucide-react';
import { createRng } from '../shared/rng';

interface WaterSortConfig {
  seed: number;
  colors: number;
  emptyTubes: number;
  tubeCapacity: number;
  totalTubes: number;
}

interface Props {
  config: WaterSortConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

const LIQUID_PALETTE = [
  { dark: '#991b1b', mid: '#ef4444', light: '#fca5a5', glow: 'rgba(239,68,68,0.45)' },
  { dark: '#1e40af', mid: '#3b82f6', light: '#93c5fd', glow: 'rgba(59,130,246,0.45)' },
  { dark: '#a16207', mid: '#eab308', light: '#fef08a', glow: 'rgba(234,179,8,0.45)' },
  { dark: '#166534', mid: '#22c55e', light: '#86efac', glow: 'rgba(34,197,94,0.45)' },
  { dark: '#6b21a8', mid: '#a855f7', light: '#d8b4fe', glow: 'rgba(168,85,247,0.45)' },
  { dark: '#c2410c', mid: '#f97316', light: '#fdba74', glow: 'rgba(249,115,22,0.45)' },
  { dark: '#9d174d', mid: '#ec4899', light: '#f9a8d4', glow: 'rgba(236,72,153,0.45)' },
  { dark: '#155e75', mid: '#06b6d4', light: '#67e8f9', glow: 'rgba(6,182,212,0.45)' },
  { dark: '#3f6212', mid: '#84cc16', light: '#d9f99d', glow: 'rgba(132,204,22,0.45)' },
  { dark: '#78350f', mid: '#b45309', light: '#fcd34d', glow: 'rgba(180,83,9,0.45)' },
  { dark: '#3730a3', mid: '#6366f1', light: '#a5b4fc', glow: 'rgba(99,102,241,0.45)' },
  { dark: '#065f46', mid: '#10b981', light: '#6ee7b7', glow: 'rgba(16,185,129,0.45)' },
];

type Tube = number[];

interface PourAnim {
  fromIdx: number;
  toIdx: number;
  colorId: number;
  dx: number;
  dy: number;
  tiltDeg: number;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  active: boolean;
  nextTubes: Tube[];
}

function isSolvedTube(tube: Tube, capacity: number): boolean {
  return tube.length === capacity && tube.every((c) => c === tube[0]);
}

function generateInitialTubes(seed: number, colors: number, emptyTubes: number, capacity: number): Tube[] {
  const rng = createRng(seed);
  const pool: number[] = [];
  for (let c = 1; c <= colors; c++) {
    for (let k = 0; k < capacity; k++) pool.push(c);
  }

  for (let attempt = 0; attempt < 30; attempt++) {
    const shuffled = rng.shuffle(pool);
    const tubes: Tube[] = [];
    for (let i = 0; i < colors; i++) {
      tubes.push(shuffled.slice(i * capacity, (i + 1) * capacity));
    }
    for (let e = 0; e < emptyTubes; e++) tubes.push([]);
    if (!tubes.some((t) => isSolvedTube(t, capacity))) {
      return tubes;
    }
  }

  const tubes: Tube[] = [];
  for (let i = 0; i < colors; i++) {
    tubes.push(pool.slice(i * capacity, (i + 1) * capacity));
  }
  for (let i = 0; i < colors; i++) {
    const j = (i + 1) % colors;
    const tmp = tubes[i][capacity - 1];
    tubes[i][capacity - 1] = tubes[j][0];
    tubes[j][0] = tmp;
  }
  for (let e = 0; e < emptyTubes; e++) tubes.push([]);
  return tubes;
}

export function WaterSortGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, colors, emptyTubes, tubeCapacity } = config;

  const initialTubes = useMemo(
    () => generateInitialTubes(seed, colors, emptyTubes, tubeCapacity),
    [seed, colors, emptyTubes, tubeCapacity],
  );

  const [tubes, setTubes] = useState<Tube[]>(initialTubes);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [pourAnim, setPourAnim] = useState<PourAnim | null>(null);

  const arenaRef = useRef<HTMLDivElement>(null);
  const tubeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTubes(initialTubes);
    setSelectedIdx(null);
    setMoves(0);
    setPourAnim(null);
  }, [initialTubes]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const { solvedCount, visualProgress } = useMemo(() => {
    let solved = 0;
    let sameNeighbors = 0;
    for (const t of tubes) {
      if (isSolvedTube(t, tubeCapacity)) solved++;
      for (let i = 1; i < t.length; i++) {
        if (t[i] === t[i - 1]) sameNeighbors++;
      }
    }
    const maxAdj = colors * (tubeCapacity - 1);
    const prog =
      solved >= colors
        ? 1
        : Math.min(0.99, Math.max(solved / colors, (sameNeighbors / Math.max(1, maxAdj)) * 0.92));
    return { solvedCount: solved, visualProgress: prog };
  }, [tubes, colors, tubeCapacity]);

  useEffect(() => {
    onScoreChange(solvedCount, visualProgress);
    if (solvedCount >= colors && !disabled && !pourAnim) {
      onFinish({ score: colors });
    }
  }, [solvedCount, visualProgress, colors, disabled, pourAnim, onScoreChange, onFinish]);

  const canPour = useCallback(
    (fromIdx: number, toIdx: number, cur: Tube[]): boolean => {
      if (fromIdx === toIdx) return false;
      const src = cur[fromIdx];
      const dst = cur[toIdx];
      if (!src || !dst || src.length === 0 || dst.length >= tubeCapacity) return false;
      if (isSolvedTube(src, tubeCapacity)) return false;
      if (dst.length === 0) return true;
      return src[src.length - 1] === dst[dst.length - 1];
    },
    [tubeCapacity],
  );

  const commitActivePour = useCallback(() => {
    if (!pourAnim) return null;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const committed = pourAnim.nextTubes;
    setTubes(committed);
    setPourAnim(null);
    return committed;
  }, [pourAnim]);

  function handleTubeClick(idx: number) {
    if (disabled) return;
    const workingTubes = pourAnim ? commitActivePour() ?? tubes : tubes;

    if (selectedIdx === null) {
      if (workingTubes[idx].length === 0 || isSolvedTube(workingTubes[idx], tubeCapacity)) return;
      setSelectedIdx(idx);
      return;
    }

    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }

    if (!canPour(selectedIdx, idx, workingTubes)) {
      if (workingTubes[idx].length > 0 && !isSolvedTube(workingTubes[idx], tubeCapacity)) {
        setSelectedIdx(idx);
      } else {
        setSelectedIdx(null);
      }
      return;
    }

    const fromIdx = selectedIdx;
    const toIdx = idx;
    const next = workingTubes.map((t) => t.slice());
    const src = next[fromIdx];
    const dst = next[toIdx];
    const colorId = src[src.length - 1];
    const prevDstLen = dst.length;
    while (src.length > 0 && src[src.length - 1] === colorId && dst.length < tubeCapacity) {
      dst.push(src.pop()!);
    }

    setMoves((m) => m + 1);
    setSelectedIdx(null);

    const arenaEl = arenaRef.current;
    const srcEl = tubeRefs.current[fromIdx];
    const dstEl = tubeRefs.current[toIdx];

    if (arenaEl && srcEl && dstEl) {
      const aRect = arenaEl.getBoundingClientRect();
      const sRect = srcEl.getBoundingClientRect();
      const dRect = dstEl.getBoundingClientRect();

      // Tinh toan chinh xac toa do mieng lo khi nghieng quanh tam lo
      const W = sRect.width;
      const H = sRect.height;
      const pourRight = sRect.left <= dRect.left;
      const tiltDeg = pourRight ? 48 : -48;
      const rad = (tiltDeg * Math.PI) / 180;

      // Vi tri mep mieng lo trong he toa do cuc bo quanh tam (0, 0)
      const lx = pourRight ? W * 0.42 : -W * 0.42;
      const ly = -H / 2 + 4;
      const rx = lx * Math.cos(rad) - ly * Math.sin(rad);
      const ry = lx * Math.sin(rad) + ly * Math.cos(rad);

      // Tam lo nguon trong arenaRef (bo qua hieu ung translateY(-14px) neu dang chon)
      const srcCx = sRect.left - aRect.left + W / 2;
      const srcCy = sRect.top - aRect.top + H / 2 + 14;

      // Dich den cua mieng lo rot: nam ngay phia tren tam mieng lo dich 12px
      const dstMouthX = dRect.left - aRect.left + dRect.width / 2;
      const dstMouthY = dRect.top - aRect.top - 12;

      const dx = dstMouthX - (srcCx + rx);
      const dy = dstMouthY - (srcCy + ry);

      // Muc nuoc dich hien tai de tia nuoc cham dung mat thoang
      const fillRatio = Math.max(0.10, prevDstLen / tubeCapacity);
      const ey = dRect.top - aRect.top + dRect.height * (1 - fillRatio * 0.80);

      const anim: PourAnim = {
        fromIdx,
        toIdx,
        colorId,
        dx,
        dy,
        tiltDeg,
        sx: dstMouthX + (pourRight ? -4 : 4),
        sy: dstMouthY + 2,
        ex: dstMouthX,
        ey,
        active: false,
        nextTubes: next,
      };
      setPourAnim(anim);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setPourAnim((cur) => (cur ? { ...cur, active: true } : null));
        });
      });

      timerRef.current = window.setTimeout(() => {
        setTubes(next);
        setPourAnim(null);
        timerRef.current = null;
      }, 520);
    } else {
      setTubes(next);
    }
  }

  function handleReset() {
    if (disabled) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setPourAnim(null);
    setTubes(initialTubes);
    setSelectedIdx(null);
    setMoves(0);
  }

  const pct = Math.round(visualProgress * 100);
  const tubeHeight = tubeCapacity * 36 + 18;

  return (
    <div className="flex flex-col items-center gap-5 p-3 sm:p-6 select-none">
      {/* Toolbar gon: chi hien thi tien do & choi lai (an nut Hoan tac va #So mau) */}
      <div className="w-full max-w-[700px] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold">
            Hoàn thành:{' '}
            <strong className="font-mono text-emerald-300">
              {solvedCount}/{colors}
            </strong>{' '}
            ống ({pct}%)
          </span>
          <span className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-slate-400">
            {moves} bước
          </span>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={handleReset}
          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Chơi lại
        </button>
      </div>

      {/* Arena voi hieu ung dong nuoc chay & song mat thoang */}
      <div
        ref={arenaRef}
        className="relative flex flex-wrap items-end justify-center gap-3.5 sm:gap-7 max-w-[720px] pt-14 sm:pt-16 pb-4 px-2 sm:px-4"
      >
        {pourAnim && (() => {
          const pal = LIQUID_PALETTE[(pourAnim.colorId - 1) % LIQUID_PALETTE.length];
          const midX = (pourAnim.sx + pourAnim.ex) / 2;
          const midY = pourAnim.sy + (pourAnim.ey - pourAnim.sy) * 0.35;
          const pathD = `M ${pourAnim.sx} ${pourAnim.sy} Q ${midX} ${midY} ${pourAnim.ex} ${pourAnim.ey}`;
          return (
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-30 overflow-visible">
              <defs>
                <linearGradient id="pour-stream" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={pal.light} />
                  <stop offset="55%" stopColor={pal.mid} />
                  <stop offset="100%" stopColor={pal.dark} />
                </linearGradient>
              </defs>
              {/* Tia nuoc chinh */}
              <path
                d={pathD}
                fill="none"
                stroke="url(#pour-stream)"
                strokeWidth={pourAnim.active ? 8 : 1}
                strokeLinecap="round"
                opacity={pourAnim.active ? 0.92 : 0}
                style={{ transition: 'opacity 140ms ease, stroke-width 180ms ease' }}
              />
              {/* Dong chay chuyen dong lien tuc ben trong tia nuoc */}
              {pourAnim.active && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="10 8"
                  opacity="0.55"
                  className="animate-pour-flow"
                />
              )}
              {/* Bot nuoc & loe sang tai diem cham */}
              {pourAnim.active && (
                <>
                  <ellipse cx={pourAnim.ex} cy={pourAnim.ey} rx="12" ry="4" fill={pal.light} opacity="0.8" />
                  <circle cx={pourAnim.ex - 5} cy={pourAnim.ey - 6} r="2.2" fill={pal.light} opacity="0.85" />
                  <circle cx={pourAnim.ex + 6} cy={pourAnim.ey - 4} r="1.8" fill="#fff" opacity="0.75" />
                </>
              )}
            </svg>
          );
        })()}

        {tubes.map((tube, idx) => {
          const isPourSrc = pourAnim?.fromIdx === idx;
          const isPourDst = pourAnim?.toIdx === idx;
          const isSel = selectedIdx === idx;
          const isSolved = isSolvedTube(tube, tubeCapacity);
          const isValidTarget = selectedIdx !== null && selectedIdx !== idx && canPour(selectedIdx, idx, tubes);

          const displayedTube = isPourSrc
            ? pourAnim.active
              ? pourAnim.nextTubes[idx]
              : tube
            : isPourDst
              ? pourAnim.active
                ? pourAnim.nextTubes[idx]
                : tube
              : tube;

          const transformStyle = isPourSrc
            ? pourAnim.active
              ? `translate(${pourAnim.dx}px, ${pourAnim.dy}px) rotate(${pourAnim.tiltDeg}deg)`
              : 'translate(0px, -14px) rotate(0deg)'
            : isSel
              ? 'translateY(-14px)'
              : undefined;

          return (
            <button
              key={idx}
              ref={(el) => {
                tubeRefs.current[idx] = el;
              }}
              type="button"
              disabled={disabled}
              onClick={() => handleTubeClick(idx)}
              style={{
                transform: transformStyle,
                transformOrigin: 'center center',
                transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className={`group relative flex flex-col items-center cursor-pointer ${
                isPourSrc ? 'z-40' : isSel ? 'z-20' : 'z-10'
              } ${!isSel && !isPourSrc && isValidTarget ? 'hover:-translate-y-1.5' : ''}`}
            >
              {isSolved && !isPourSrc && (
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
              )}

              {/* Rim ong nghiem */}
              <div
                className={`w-12 sm:w-16 h-2.5 sm:h-3 rounded-full border-2 shadow-inner transition-colors ${
                  isSel || isPourSrc
                    ? 'border-cyan-300 bg-cyan-400/20'
                    : isSolved
                      ? 'border-emerald-400/80 bg-emerald-400/15'
                      : isValidTarget
                        ? 'border-amber-300/80 bg-amber-300/10'
                        : 'border-slate-400/60 bg-slate-800/50'
                }`}
              />

              {/* Than ong thuy tinh */}
              <div
                className={`relative -mt-1.5 w-11 sm:w-14 rounded-b-[24px] sm:rounded-b-[28px] border-2 border-t-0 overflow-hidden flex flex-col justify-end p-1 bg-slate-950/55 backdrop-blur-sm transition-shadow touch-manipulation ${
                  isSel || isPourSrc
                    ? 'border-cyan-300 shadow-[0_0_26px_rgba(34,211,238,0.45)]'
                    : isSolved
                      ? 'border-emerald-400/80 shadow-[0_0_18px_rgba(52,211,153,0.3)]'
                      : isValidTarget
                        ? 'border-amber-300/80'
                        : 'border-slate-400/55'
                }`}
                style={{ height: `${tubeHeight}px` }}
              >
                {/* Phan chieu thuy tinh */}
                <div
                  className="absolute inset-0 pointer-events-none z-20"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 22%, rgba(255,255,255,0.0) 75%, rgba(255,255,255,0.16) 100%)',
                  }}
                />
                <div className="absolute inset-y-2 left-1.5 w-1 rounded-full bg-white/30 pointer-events-none z-20" />

                {/* Cac lop nuoc phan tang ro net voi duong vien ngan tang + song mat thoang */}
                <div className="w-full flex flex-col-reverse z-10">
                  {Array.from({ length: tubeCapacity }, (_, layerIdx) => {
                    const colorId = displayedTube[layerIdx];
                    const pal = colorId ? LIQUID_PALETTE[(colorId - 1) % LIQUID_PALETTE.length] : null;
                    const isTopFilled = colorId != null && layerIdx === displayedTube.length - 1;
                    const isBottom = layerIdx === 0;
                    const layerH = (tubeHeight - 14) / tubeCapacity;

                    return (
                      <div
                        key={layerIdx}
                        style={{
                          height: colorId ? `${layerH}px` : '0px',
                          opacity: colorId ? 1 : 0,
                          background: pal
                            ? `linear-gradient(180deg, ${pal.light} 0%, ${pal.mid} 24%, ${pal.dark} 100%)`
                            : 'transparent',
                          boxShadow: colorId
                            ? 'inset 0 1px 0 rgba(255,255,255,0.38), inset 0 -2px 0 rgba(0,0,0,0.42)'
                            : 'none',
                          transition: 'height 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
                        }}
                        className={`relative w-full overflow-hidden ${isBottom ? 'rounded-b-[20px] sm:rounded-b-[22px]' : ''}`}
                      >
                        {/* Song nuoc chuyen dong tren lop mat thoang */}
                        {isTopFilled && pal && (
                          <div className="absolute top-0 left-0 w-[200%] h-2.5 overflow-hidden animate-water-wave pointer-events-none">
                            <svg viewBox="0 0 120 12" preserveAspectRatio="none" className="w-full h-full">
                              <path
                                d="M0 6 Q15 0 30 6 T60 6 T90 6 T120 6 L120 12 L0 12 Z"
                                fill={pal.light}
                                opacity="0.6"
                              />
                            </svg>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Chọn một lọ để nhấc lên và bấm sang lọ cùng màu hoặc lọ trống để rót nước.
      </p>

      {solvedCount >= colors && !pourAnim && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Hoàn thành phân loại toàn bộ màu nước!
        </div>
      )}
    </div>
  );
}

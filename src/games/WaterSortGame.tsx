import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lightbulb, RotateCcw, Sparkles } from 'lucide-react';
import {
  applyPourMove,
  canPourTube,
  computePourGeometry,
  computeWaterSortMetrics,
  findWaterSortHint,
  generateInitialTubes,
  getWaterSortGridLayout,
  isSolvedTube,
} from './watersort/logic';
import { getLiquidColor } from './watersort/palette';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import { computeWaterSortUiHints } from './tier3Logic';
import type { PourAnim, Tube, WaterSortGameProps } from './watersort/types';

// Đổi thành true nếu muốn hiện lại nút Gợi ý để test, false để ẩn đi
const SHOW_HINT_BUTTON = false;

export function WaterSortGame({
  config,
  disabled,
  onScoreChange,
  onFinish,
}: WaterSortGameProps) {
  const { seed, colors, emptyTubes, tubeCapacity } = config;

  const initialTubes = useMemo(
    () => generateInitialTubes(seed, colors, emptyTubes, tubeCapacity),
    [seed, colors, emptyTubes, tubeCapacity],
  );

  const [tubes, setTubes] = useState<Tube[]>(initialTubes);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  // [TẠM THỜI ĐỂ TEST] State gợi ý (xóa cùng nút Gợi ý khi test xong)
  const [hintMove, setHintMove] = useState<{ fromIdx: number; toIdx: number } | null>(null);
  const [pourAnim, setPourAnim] = useState<PourAnim | null>(null);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [justSolvedIdx, setJustSolvedIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const tubeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);
  const prevSolvedSetRef = useRef<Set<number>>(new Set());
  const onScoreChangeRef = useRef(onScoreChange);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onScoreChangeRef.current = onScoreChange;
  }, [onScoreChange]);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    clearTimers();
    finishedRef.current = false;
    prevSolvedSetRef.current = new Set();
    setTubes(initialTubes);
    setSelectedIdx(null);
    setHintMove(null);
    setPourAnim(null);
    setShakeIdx(null);
    setJustSolvedIdx(null);
    setMoves(0);
    setFeedback(null);
    setWon(false);
    onScoreChangeRef.current(0, 0);
  }, [initialTubes, clearTimers]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const { solvedCount, visualProgress } = useMemo(
    () => computeWaterSortMetrics(tubes, colors, tubeCapacity),
    [tubes, colors, tubeCapacity],
  );

  const { validTargets, solvedIndices } = useMemo(
    () => computeWaterSortUiHints(tubes, pourAnim ? null : selectedIdx, tubeCapacity),
    [tubes, pourAnim, selectedIdx, tubeCapacity],
  );

  useEffect(() => {
    if (pourAnim) return;
    let newlySolved: number | null = null;
    for (const idx of solvedIndices) {
      if (!prevSolvedSetRef.current.has(idx)) {
        newlySolved = idx;
      }
    }
    prevSolvedSetRef.current = new Set(solvedIndices);
    if (newlySolved !== null) {
      setJustSolvedIdx(newlySolved);
      const id = window.setTimeout(() => {
        setJustSolvedIdx((cur) => (cur === newlySolved ? null : cur));
      }, 650);
      timersRef.current.push(id);
    }
  }, [solvedIndices, pourAnim]);

  const showMicroFeedback = useCallback((msg: string) => {
    setFeedback(msg);
    const id = window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 1400);
    timersRef.current.push(id);
  }, []);

  const triggerShake = useCallback((idx: number) => {
    setShakeIdx(idx);
    const id = window.setTimeout(() => {
      setShakeIdx((prev) => (prev === idx ? null : prev));
    }, 360);
    timersRef.current.push(id);
  }, []);

  const commitTubesState = useCallback(
    (nextTubes: Tube[], nextMoves: number) => {
      setTubes(nextTubes);
      setMoves(nextMoves);

      const metrics = computeWaterSortMetrics(nextTubes, colors, tubeCapacity);
      onScoreChangeRef.current(metrics.solvedCount, metrics.visualProgress);

      if (metrics.solvedCount >= colors && !finishedRef.current) {
        finishedRef.current = true;
        setWon(true);
        const id = window.setTimeout(() => {
          onFinishRef.current({ score: colors });
        }, 420);
        timersRef.current.push(id);
      }
    },
    [colors, tubeCapacity],
  );

  const startPour = useCallback(
    (fromIdx: number, toIdx: number) => {
      const moveResult = applyPourMove(fromIdx, toIdx, tubes, tubeCapacity);
      if (!moveResult) return;

      setSelectedIdx(null);
      setHintMove(null);
      setFeedback(null);

      const boardEl = boardRef.current;
      const srcEl = tubeRefs.current[fromIdx];
      const dstEl = tubeRefs.current[toIdx];

      if (!boardEl || !srcEl || !dstEl) {
        commitTubesState(moveResult.nextTubes, moves + 1);
        return;
      }

      const boardRect = boardEl.getBoundingClientRect();
      const srcRect = srcEl.getBoundingClientRect();
      const dstRect = dstEl.getBoundingClientRect();

      const geom = computePourGeometry(
        boardRect,
        srcRect,
        dstRect,
        moveResult.prevDstLen,
        moveResult.pouredCount,
        tubeCapacity,
      );

      setPourAnim({
        fromIdx,
        toIdx,
        colorId: moveResult.colorId,
        pouredCount: moveResult.pouredCount,
        prevDstLen: moveResult.prevDstLen,
        ...geom,
        stage: 'move',
        nextTubes: moveResult.nextTubes,
      });

      const pourTimer = window.setTimeout(() => {
        setPourAnim((curr) => (curr ? { ...curr, stage: 'pour' } : null));
      }, 200);

      const returnTimer = window.setTimeout(() => {
        setPourAnim((curr) =>
          curr ? { ...curr, dx: 0, dy: 0, tiltDeg: 0, stage: 'return' } : null,
        );
        commitTubesState(moveResult.nextTubes, moves + 1);
      }, 520);

      const doneTimer = window.setTimeout(() => {
        setPourAnim(null);
      }, 700);

      timersRef.current.push(pourTimer, returnTimer, doneTimer);
    },
    [tubes, tubeCapacity, moves, commitTubesState],
  );

  const handleTubeClick = useCallback(
    (idx: number) => {
      if (disabled || won || pourAnim) return;
      setHintMove(null);

      if (selectedIdx === null) {
        const clicked = tubes[idx];
        if (!clicked || clicked.length === 0) {
          triggerShake(idx);
          showMicroFeedback('Ống này đang rỗng — hãy chọn ống có màu để rót.');
          return;
        }
        if (isSolvedTube(clicked, tubeCapacity)) {
          showMicroFeedback('Ống này đã hoàn thành!');
          return;
        }
        setSelectedIdx(idx);
        return;
      }

      if (selectedIdx === idx) {
        setSelectedIdx(null);
        return;
      }

      if (canPourTube(selectedIdx, idx, tubes, tubeCapacity)) {
        startPour(selectedIdx, idx);
        return;
      }

      triggerShake(idx);
      const dst = tubes[idx];
      if (dst.length >= tubeCapacity) {
        showMicroFeedback('Ống đích đã đầy!');
      } else {
        showMicroFeedback('Chỉ rót được vào ống rỗng hoặc cùng màu trên cùng.');
      }
      setSelectedIdx(null);
    },
    [
      disabled,
      won,
      pourAnim,
      selectedIdx,
      tubes,
      tubeCapacity,
      triggerShake,
      showMicroFeedback,
      startPour,
    ],
  );

  const handleReset = useCallback(() => {
    if (disabled || won || pourAnim) return;
    prevSolvedSetRef.current = new Set();
    setSelectedIdx(null);
    setHintMove(null);
    setJustSolvedIdx(null);
    setFeedback(null);
    setTubes(initialTubes);
    setMoves(0);
    onScoreChangeRef.current(0, 0);
    showMicroFeedback('Đã xếp lại bàn chơi ban đầu.');
  }, [disabled, won, pourAnim, initialTubes, showMicroFeedback]);

  // === [TẠM THỜI ĐỂ TEST] Hàm xử lý nút Gợi ý (xóa cùng nút Gợi ý khi test xong) ===
  const handleHint = useCallback(() => {
    if (disabled || won || pourAnim) return;
    if (hintMove && canPourTube(hintMove.fromIdx, hintMove.toIdx, tubes, tubeCapacity)) {
      startPour(hintMove.fromIdx, hintMove.toIdx);
      return;
    }
    const next = findWaterSortHint(tubes, tubeCapacity);
    if (!next) {
      showMicroFeedback('Không còn nước đi gợi ý hợp lệ — thử Xếp lại nhé!');
      return;
    }
    setHintMove(next);
    setSelectedIdx(next.fromIdx);
    showMicroFeedback(
      `Gợi ý: rót #${next.fromIdx + 1} → #${next.toIdx + 1} (bấm Gợi ý lần nữa để rót)`,
    );
  }, [disabled, won, pourAnim, hintMove, tubes, tubeCapacity, startPour, showMicroFeedback]);
  // === HẾT HÀM XỬ LÝ NÚT GỢI Ý ===

  useGameHotkeys({
    Escape: () => {
      if (!disabled && !won && !pourAnim) setSelectedIdx(null);
    },
    KeyR: () => {
      if (moves > 0) handleReset();
    },
  });

  const streamSpec = pourAnim ? getLiquidColor(pourAnim.colorId) : null;
  const pct = Math.round(visualProgress * 100);
  const segmentHeightPct = 100 / tubeCapacity;
  const { colsClass, isDense, isUltraDense } = getWaterSortGridLayout(tubes.length);

  return (
    <div
      data-testid="watersort-game"
      className={`w-full max-w-[840px] mx-auto select-none animate-pop ${
        isDense ? 'px-1.5 sm:px-6 py-2.5 sm:py-5' : 'px-2 sm:px-6 py-3 sm:py-5'
      }`}
    >
      <section
        aria-label="Trò chơi Rót Nước"
        className={`w-full relative ${isDense ? 'space-y-2.5 sm:space-y-4' : 'space-y-4'}`}
      >

        {/* Compact Unboxed Top HUD */}
        <header className={`relative border-b border-white/10 ${isDense ? 'space-y-2 pb-2 sm:pb-3' : 'space-y-2.5 pb-3'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="font-semibold text-slate-400">
                Hoàn thành{' '}
                <strong
                  data-testid="watersort-solved-count"
                  className="font-mono text-sm font-extrabold text-emerald-300 tabular-nums"
                >
                  {solvedCount}/{colors}
                </strong>
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-slate-400">
                <strong
                  data-testid="watersort-moves"
                  className="font-mono text-sm font-extrabold text-white tabular-nums"
                >
                  {moves}
                </strong>{' '}
                nước
              </span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline font-mono font-bold text-cyan-300 tabular-nums">
                {pct}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              {SHOW_HINT_BUTTON && (
                <button
                  type="button"
                  data-testid="watersort-hint-btn"
                  onClick={handleHint}
                  disabled={disabled || won || !!pourAnim}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0 transition cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
                  <span>Gợi ý</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleReset}
                disabled={disabled || won || !!pourAnim || moves === 0}
                title="Xếp lại bàn chơi (phím R)"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-rose-500/20 hover:border-rose-400/40 disabled:opacity-40 disabled:cursor-not-allowed border border-white/10 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 transition cursor-pointer active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-300" />
                <span>Xếp lại</span>
                <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
                  R
                </kbd>
              </button>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-slate-800/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </header>

        {/* Micro Status / Victory Banner */}
        <div className="relative min-h-[26px] flex items-center justify-center">
          {won ? (
            <div
              data-testid="watersort-victory"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-300 tabular-nums animate-pop"
            >
              <Sparkles className="w-4 h-4 text-emerald-300" />
              <span>
                Hoàn thành {colors}/{colors} ống trong {moves} bước!
              </span>
            </div>
          ) : feedback ? (
            <div
              role="status"
              className="inline-flex items-center gap-2 text-xs font-medium text-cyan-200 animate-pop"
            >
              {feedback}
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center">
              {selectedIdx !== null
                ? `Đang chọn ống #${selectedIdx + 1} — chạm vào ống đích cùng màu hoặc ống rỗng để rót`
                : 'Chạm vào 1 ống để nhấc lên, sau đó chạm ống đích để rót chất lỏng cùng màu'}
            </p>
          )}
        </div>

        {/* Tubes Arena Board */}
        <div
          ref={boardRef}
          className={`relative ${
            isUltraDense
              ? 'pt-6 sm:pt-9 pb-2 sm:pb-3 px-0.5 sm:px-4'
              : isDense
                ? 'pt-7 sm:pt-9 pb-2 sm:pb-3 px-1 sm:px-4'
                : 'pt-9 pb-3 px-1 sm:px-4'
          }`}
        >
          {/* Continuous Glossy SVG Pour Stream */}
          {pourAnim && pourAnim.stage === 'pour' && streamSpec && (
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full z-30 overflow-visible"
            >
              <defs>
                <filter id="liquid-glow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <path
                d={`M ${pourAnim.sx} ${pourAnim.sy} Q ${(pourAnim.sx + pourAnim.ex) / 2} ${(pourAnim.sy + pourAnim.ey) / 2 - 12} ${pourAnim.ex} ${pourAnim.ey}`}
                fill="none"
                stroke={streamSpec.mid}
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.32"
                filter="url(#liquid-glow)"
              />

              <path
                d={`M ${pourAnim.sx} ${pourAnim.sy} Q ${(pourAnim.sx + pourAnim.ex) / 2} ${(pourAnim.sy + pourAnim.ey) / 2 - 12} ${pourAnim.ex} ${pourAnim.ey}`}
                fill="none"
                stroke={streamSpec.mid}
                strokeWidth="6.5"
                strokeLinecap="round"
              />

              <path
                d={`M ${pourAnim.sx} ${pourAnim.sy} Q ${(pourAnim.sx + pourAnim.ex) / 2} ${(pourAnim.sy + pourAnim.ey) / 2 - 12} ${pourAnim.ex} ${pourAnim.ey}`}
                fill="none"
                stroke={streamSpec.light}
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.45"
                className="animate-stream-shimmer"
              />

              <circle
                cx={pourAnim.ex}
                cy={pourAnim.ey}
                r="7"
                fill="none"
                stroke={streamSpec.light}
                strokeWidth="2"
                className="animate-pour-ripple"
              />
              <circle
                cx={pourAnim.ex}
                cy={pourAnim.ey}
                r="5"
                fill={streamSpec.light}
                opacity="0.9"
              />
            </svg>
          )}

          <div
            data-testid="watersort-grid"
            className={`grid ${colsClass} justify-items-center ${
              isUltraDense
                ? 'gap-x-1 gap-y-5 sm:gap-x-5 sm:gap-y-11'
                : isDense
                  ? 'gap-x-2 gap-y-6 sm:gap-x-5 sm:gap-y-11'
                  : 'gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-11'
            }`}
          >
            {tubes.map((baseTube, idx) => {
              const isSelected = selectedIdx === idx && !pourAnim;
              const isPourSrc = pourAnim?.fromIdx === idx;
              const isPourDst = pourAnim?.toIdx === idx;
              const isReturning = isPourSrc && pourAnim.stage === 'return';

              let renderTube = baseTube;
              if (isPourSrc && pourAnim.stage === 'return') {
                renderTube = pourAnim.nextTubes[idx];
              } else if (isPourDst && (pourAnim.stage === 'move' || pourAnim.stage === 'pour')) {
                renderTube = pourAnim.nextTubes[idx];
              }

              const isSolved = !pourAnim && solvedIndices.has(idx);
              const isJustSolved = justSolvedIdx === idx;
              const isHintTarget = SHOW_HINT_BUTTON && !pourAnim && hintMove?.toIdx === idx;
              const isValidTarget = validTargets.has(idx);

              const topColor =
                renderTube.length > 0
                  ? getLiquidColor(renderTube[renderTube.length - 1])
                  : null;

              const dynamicTransform = isPourSrc
                ? isReturning
                  ? 'translate(0px, 0px) rotate(0deg)'
                  : `translate(${pourAnim.dx}px, ${pourAnim.dy}px) rotate(${pourAnim.tiltDeg}deg)`
                : isSelected
                  ? isUltraDense
                    ? 'translateY(-10px) scale(1.04)'
                    : 'translateY(-14px) scale(1.04)'
                  : 'translateY(0px) rotate(0deg)';

              const tubeGlowStyle =
                (isSelected || (isPourSrc && !isReturning)) && topColor
                  ? { boxShadow: `0 14px 32px -6px ${topColor.glow}` }
                  : isSolved && topColor
                    ? { boxShadow: `0 8px 24px -8px ${topColor.glow}` }
                    : undefined;

              return (
                <div
                  key={idx}
                  className={`relative flex flex-col items-center ${
                    isDense ? 'gap-1 sm:gap-2' : 'gap-2'
                  } ${isPourSrc ? 'z-20' : 'z-10'}`}
                >
                  {isSolved && (
                    <span
                      aria-label={`Ống ${idx + 1} đã hoàn thành`}
                      className={`absolute z-30 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shadow-[0_0_12px_rgba(52,211,153,0.75)] animate-pop ${
                        isUltraDense ? '-top-5 sm:-top-6 w-4 h-4 sm:w-5 sm:h-5' : '-top-6 w-5 h-5'
                      }`}
                    >
                      <Check className={isUltraDense ? 'w-2.5 h-2.5 sm:w-3 sm:h-3' : 'w-3 h-3'} strokeWidth={3} />
                    </span>
                  )}

                  {isJustSolved && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-2 rounded-[32px] border-2 border-emerald-400/80 animate-tube-flare z-30"
                    />
                  )}

                  <button
                    ref={(el) => {
                      tubeRefs.current[idx] = el;
                    }}
                    type="button"
                    data-testid={`watersort-tube-${idx}`}
                    onClick={() => handleTubeClick(idx)}
                    disabled={disabled || won}
                    aria-label={`Ống ${idx + 1}, chứa ${baseTube.length}/${tubeCapacity} tầng${isSolved ? ', đã hoàn thành' : ''}`}
                    style={{
                      transform: dynamicTransform,
                      transition:
                        'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms ease, box-shadow 200ms ease',
                      ...tubeGlowStyle,
                    }}
                    className={`group relative border-2 flex flex-col-reverse overflow-visible touch-manipulation cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      isUltraDense
                        ? 'w-[42px] sm:w-[64px] h-[122px] sm:h-[176px] rounded-b-[20px] sm:rounded-b-[28px] rounded-t-md sm:rounded-t-lg'
                        : isDense
                          ? 'w-[48px] sm:w-[64px] h-[134px] sm:h-[178px] rounded-b-[22px] sm:rounded-b-[28px] rounded-t-md sm:rounded-t-lg'
                          : 'w-[56px] sm:w-[66px] h-[156px] sm:h-[180px] rounded-b-[28px] rounded-t-lg'
                    } ${
                      shakeIdx === idx ? 'animate-tube-shake border-rose-400/80' : ''
                    } ${
                      isSelected || (isPourSrc && !isReturning)
                        ? 'border-white/80 bg-slate-900/55'
                        : isHintTarget
                          ? 'border-amber-400/90 bg-amber-500/15 ring-2 ring-amber-400/45'
                          : isSolved
                            ? 'border-emerald-400/70 bg-emerald-950/25'
                            : isValidTarget
                              ? 'border-cyan-400/75 bg-cyan-950/20 hover:-translate-y-1.5'
                              : isPourDst
                                ? 'border-cyan-300/80 bg-slate-900/50'
                                : 'border-slate-500/45 hover:border-slate-300/65 bg-slate-900/45 hover:-translate-y-1'
                    }`}
                  >
                    {/* Flared Glass Rim */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -top-1.5 -inset-x-1 h-2.5 rounded-full border transition-colors ${
                        isSelected || (isPourSrc && !isReturning)
                          ? 'border-white/80 bg-white/15'
                          : isValidTarget
                            ? 'border-cyan-300/75 bg-cyan-400/15'
                            : isSolved
                              ? 'border-emerald-300/70 bg-emerald-400/15'
                              : 'border-slate-400/45 bg-slate-800/80'
                      }`}
                    />

                    {/* Inner Clipped Glass Chamber */}
                    <span
                      className={`relative w-full h-full overflow-hidden flex flex-col-reverse p-[2px] ${
                        isUltraDense
                          ? 'rounded-b-[18px] sm:rounded-b-[26px] rounded-t-[4px] sm:rounded-t-[6px]'
                          : isDense
                            ? 'rounded-b-[20px] sm:rounded-b-[26px] rounded-t-[4px] sm:rounded-t-[6px]'
                            : 'rounded-b-[26px] rounded-t-[6px]'
                      }`}
                    >
                      {/* Left Glass Specular Highlight */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-2 left-1.5 w-1.5 rounded-full bg-gradient-to-b from-white/30 via-white/10 to-transparent z-20"
                      />

                      {renderTube.map((colorId, layerIdx) => {
                        const spec = getLiquidColor(colorId);
                        const isBottom = layerIdx === 0;
                        const isTopLayer = layerIdx === renderTube.length - 1;

                        const isDrainingLayer =
                          isPourSrc &&
                          pourAnim.stage === 'pour' &&
                          layerIdx >= baseTube.length - pourAnim.pouredCount;

                        const isIncomingCollapsed =
                          isPourDst &&
                          pourAnim.stage === 'move' &&
                          layerIdx >= pourAnim.prevDstLen;

                        const collapsed = isDrainingLayer || isIncomingCollapsed;

                        return (
                          <span
                            key={`${idx}-${layerIdx}`}
                            style={{
                              height: collapsed ? '0%' : `${segmentHeightPct}%`,
                              opacity: collapsed ? 0 : 1,
                              borderTopWidth: collapsed ? '0px' : '1px',
                              transition:
                                'height 290ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
                              background: `linear-gradient(135deg, ${spec.light} 0%, ${spec.mid} 42%, ${spec.dark} 100%)`,
                              forcedColorAdjust: 'none',
                            }}
                            className={`relative w-full overflow-hidden border-black/40 ${
                              isBottom
                                ? isUltraDense
                                  ? 'rounded-b-[15px] sm:rounded-b-[23px]'
                                  : isDense
                                    ? 'rounded-b-[17px] sm:rounded-b-[23px]'
                                    : 'rounded-b-[23px]'
                                : ''
                            }`}
                          >
                            {isTopLayer && !collapsed && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute top-0 inset-x-0.5 h-[3px] rounded-full bg-white/45"
                              />
                            )}
                          </span>
                        );
                      })}
                    </span>
                  </button>

                  <span
                    className={`font-mono text-[10px] font-bold tabular-nums ${
                      isSelected
                        ? 'text-cyan-300'
                        : isSolved
                          ? 'text-emerald-400'
                          : 'text-slate-500'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

export default WaterSortGame;

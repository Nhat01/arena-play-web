import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { generateInitialTubes, isSolvedTube } from './watersort/logic';
import { WaterSortArena } from './watersort/WaterSortArena';
import { WaterSortToolbar } from './watersort/WaterSortToolbar';
import type { PourAnim, Tube, WaterSortGameProps } from './watersort/types';

export function WaterSortGame({ config, disabled, onScoreChange, onFinish }: WaterSortGameProps) {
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

      // Tính toán chính xác tọa độ miệng lọ khi nghiêng quanh tâm lọ
      const W = sRect.width;
      const H = sRect.height;
      const pourRight = sRect.left <= dRect.left;
      const tiltDeg = pourRight ? 48 : -48;
      const rad = (tiltDeg * Math.PI) / 180;

      // Vị trí mép miệng lọ trong hệ tọa độ cục bộ quanh tâm (0, 0)
      const lx = pourRight ? W * 0.42 : -W * 0.42;
      const ly = -H / 2 + 4;
      const rx = lx * Math.cos(rad) - ly * Math.sin(rad);
      const ry = lx * Math.sin(rad) + ly * Math.cos(rad);

      // Tâm lọ nguồn trong arenaRef (bỏ qua hiệu ứng translateY(-14px) nếu đang chọn)
      const srcCx = sRect.left - aRect.left + W / 2;
      const srcCy = sRect.top - aRect.top + H / 2 + 14;

      // Đích đến của miệng lọ rót: nằm ngay phía trên tâm miệng lọ đích 12px
      const dstMouthX = dRect.left - aRect.left + dRect.width / 2;
      const dstMouthY = dRect.top - aRect.top - 12;

      const dx = dstMouthX - (srcCx + rx);
      const dy = dstMouthY - (srcCy + ry);

      // Mức nước đích hiện tại để tia nước chạm đúng mặt thoáng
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
      <WaterSortToolbar
        solvedCount={solvedCount}
        colors={colors}
        pct={pct}
        moves={moves}
        disabled={disabled}
        onReset={handleReset}
      />

      <WaterSortArena
        arenaRef={arenaRef}
        tubeRefs={tubeRefs}
        tubes={tubes}
        selectedIdx={selectedIdx}
        pourAnim={pourAnim}
        tubeCapacity={tubeCapacity}
        tubeHeight={tubeHeight}
        disabled={disabled}
        canPour={canPour}
        onTubeClick={handleTubeClick}
      />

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

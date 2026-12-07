import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles, Wrench } from 'lucide-react';
import { createRng } from '../shared/rng';
import { BLUEPRINTS, buildSeededBlueprint, poolForDifficulty } from './nutsbolts/blueprints';
import { isPointCoveredByBar } from './nutsbolts/geometry';
import { NutsBoltsBoard } from './nutsbolts/NutsBoltsBoard';
import { PLANK_THEMES } from './nutsbolts/themes';
import { useGameHotkeys } from '../shared/useGameHotkeys';
import type {
  FallingBar,
  HoleSpec,
  NutsBoltsGameProps,
} from './nutsbolts/types';

export function NutsBoltsGame({ config, disabled, onScoreChange, onFinish }: NutsBoltsGameProps) {
  const { seed, levels: totalLevels = 3, difficulty = 'medium' } = config;

  const puzzles = useMemo(() => {
    const rng = createRng(seed);
    const { poolIndices, spareCount } = poolForDifficulty(difficulty);

    return Array.from({ length: totalLevels }, (_, idx) => {
      const bp = BLUEPRINTS[poolIndices[(idx + rng.int(0, poolIndices.length)) % poolIndices.length]];
      return buildSeededBlueprint(bp, spareCount, rng.next() < 0.5, rng.int(0, PLANK_THEMES.length));
    });
  }, [seed, totalLevels, difficulty]);

  const [levelIdx, setLevelIdx] = useState(0);
  const bp = puzzles[levelIdx] ?? puzzles[0];

  const [boltedHoles, setBoltedHoles] = useState<Set<string>>(
    () => new Set(bp.holes.filter((h) => h.initialBolt).map((h) => h.id)),
  );
  const [attachedBarIds, setAttachedBarIds] = useState<Set<string>>(
    () => new Set(bp.bars.map((b) => b.id)),
  );
  const [fallingBars, setFallingBars] = useState<FallingBar[]>([]);
  const [selectedHoleId, setSelectedHoleId] = useState<string | null>(null);
  const [shakeHoleId, setShakeHoleId] = useState<string | null>(null);
  const [blockedWarn, setBlockedWarn] = useState<string | null>(null);

  const finishedRef = useRef(false);
  const warnTimerRef = useRef<number | null>(null);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const loadLevel = useCallback(
    (idx: number) => {
      const target = puzzles[idx] ?? puzzles[0];
      setBoltedHoles(new Set(target.holes.filter((h) => h.initialBolt).map((h) => h.id)));
      setAttachedBarIds(new Set(target.bars.map((b) => b.id)));
      setFallingBars([]);
      setSelectedHoleId(null);
      setShakeHoleId(null);
      setBlockedWarn(null);
    },
    [puzzles],
  );

  useEffect(() => {
    setLevelIdx(0);
    finishedRef.current = false;
    loadLevel(0);
  }, [puzzles, loadLevel]);

  useEffect(() => {
    return () => {
      if (warnTimerRef.current) window.clearTimeout(warnTimerRef.current);
    };
  }, []);

  // Vòng lặp vật lý cho các thanh rơi xuống ngoài màn hình
  useEffect(() => {
    if (fallingBars.length === 0) return;
    let raf = 0;
    const step = () => {
      setFallingBars((prev) =>
        prev
          .map((fb) => ({
            ...fb,
            dx: fb.dx + fb.vx,
            dy: fb.dy + fb.vy,
            vy: fb.vy + 0.72,
            dAngle: fb.dAngle + fb.vAngle,
            opacity: fb.dy > 260 ? Math.max(0, fb.opacity - 0.05) : fb.opacity,
          }))
          .filter((fb) => fb.dy < 460 && fb.opacity > 0.02),
      );
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [fallingBars.length]);

  const attachedBars = useMemo(
    () => bp.bars.filter((b) => attachedBarIds.has(b.id)),
    [bp.bars, attachedBarIds],
  );

  // Khoảng cách từ tâm lỗ đến trục thanh có layer cao hơn < nửa bề rộng thanh -> BỊ CHE
  const blockedHoleSet = useMemo(() => {
    const blocked = new Set<string>();
    for (const h of bp.holes) {
      const hasBolt = boltedHoles.has(h.id);
      if (!hasBolt) {
        // Lỗ trống bị che nếu có bất kỳ thanh nào (không có lỗ này) nằm đè qua trục lỗ
        const covered = attachedBars.some(
          (b) => !b.holeIds.includes(h.id) && isPointCoveredByBar(h.x, h.y, b),
        );
        if (covered) blocked.add(h.id);
      } else {
        // Ốc trong lỗ bị che nếu có thanh có layer z cao hơn (không dùng lỗ này) nằm đè lên
        let maxOwnerZ = 0;
        for (const b of attachedBars) {
          if (b.holeIds.includes(h.id) && b.z > maxOwnerZ) maxOwnerZ = b.z;
        }
        const coveredAbove = attachedBars.some(
          (b) => !b.holeIds.includes(h.id) && b.z > maxOwnerZ && isPointCoveredByBar(h.x, h.y, b),
        );
        if (coveredAbove) blocked.add(h.id);
      }
    }
    return blocked;
  }, [bp.holes, boltedHoles, attachedBars]);

  const showBlockedWarning = useCallback((msg: string, holeId: string) => {
    setShakeHoleId(holeId);
    setBlockedWarn(msg);
    window.setTimeout(() => setShakeHoleId((c) => (c === holeId ? null : c)), 320);
    if (warnTimerRef.current) window.clearTimeout(warnTimerRef.current);
    warnTimerRef.current = window.setTimeout(() => setBlockedWarn(null), 1600);
  }, []);

  const levelCleared = attachedBars.length === 0;
  const completedCount = levelIdx + (levelCleared ? 1 : 0);
  const wonAll = completedCount >= totalLevels && levelCleared;

  useGameHotkeys({
    KeyR: () => {
      if (!disabled && !levelCleared) loadLevel(levelIdx);
    },
    Escape: () => setSelectedHoleId(null),
  });

  useEffect(() => {
    const droppedInCur = bp.bars.length - attachedBars.length;
    const prog = Math.min(
      1,
      (levelIdx + droppedInCur / Math.max(1, bp.bars.length)) / Math.max(1, totalLevels),
    );
    onScoreRef.current(Math.min(totalLevels, completedCount), wonAll ? 1 : prog);

    if (wonAll && !disabled && !finishedRef.current) {
      finishedRef.current = true;
      onFinishRef.current({ score: totalLevels });
    }
  }, [completedCount, attachedBars.length, bp.bars.length, levelIdx, totalLevels, wonAll, disabled]);

  useEffect(() => {
    if (!levelCleared || levelIdx + 1 >= totalLevels) return;
    const id = window.setTimeout(() => {
      const nxt = levelIdx + 1;
      setLevelIdx(nxt);
      loadLevel(nxt);
    }, 650);
    return () => window.clearTimeout(id);
  }, [levelCleared, levelIdx, totalLevels, loadLevel]);

  const handleHoleTap = useCallback(
    (hole: HoleSpec) => {
      if (disabled || levelCleared || finishedRef.current) return;
      const hasBolt = boltedHoles.has(hole.id);
      const isBlocked = blockedHoleSet.has(hole.id);

      if (hasBolt) {
        if (isBlocked) {
          showBlockedWarning('Ốc này đang bị thanh khác đè!', hole.id);
          return;
        }
        setSelectedHoleId((cur) => (cur === hole.id ? null : hole.id));
        return;
      }

      // Đang chọn 1 con ốc và bấm vào lỗ trống
      if (!selectedHoleId) return;
      if (isBlocked) {
        showBlockedWarning('Lỗ này đang bị thanh khác đè!', hole.id);
        return;
      }

      const nextBolts = new Set(boltedHoles);
      nextBolts.delete(selectedHoleId);
      nextBolts.add(hole.id);
      setBoltedHoles(nextBolts);
      setSelectedHoleId(null);

      // Kiểm tra những thanh nào hết ốc giữ -> rơi xuống mở khóa các lỗ bên dưới
      const nextAttached = new Set(attachedBarIds);
      const newlyDropped: FallingBar[] = [];
      for (const bar of attachedBars) {
        const stillPinned = bar.holeIds.some((hid) => nextBolts.has(hid));
        if (!stillPinned) {
          nextAttached.delete(bar.id);
          newlyDropped.push({
            bar,
            dx: 0,
            dy: 0,
            vx: bar.cx < 200 ? -1.4 : 1.4,
            vy: -2.2,
            dAngle: 0,
            vAngle: bar.cx < 200 ? -2.4 : 2.4,
            opacity: 1,
          });
        }
      }
      if (newlyDropped.length > 0) {
        setAttachedBarIds(nextAttached);
        setFallingBars((prev) => [...prev, ...newlyDropped]);
      }
    },
    [
      disabled,
      levelCleared,
      boltedHoles,
      blockedHoleSet,
      selectedHoleId,
      attachedBarIds,
      attachedBars,
      showBlockedWarning,
    ],
  );

  const sortedAttached = useMemo(
    () => [...attachedBars].sort((a, b) => a.z - b.z),
    [attachedBars],
  );
  const holeMap = useMemo(() => new Map(bp.holes.map((h) => [h.id, h])), [bp.holes]);

  return (
    <div className="flex flex-col items-center gap-3 p-2 sm:p-5 select-none">
      {/* HUD */}
      <div className="w-full max-w-[460px] flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 text-xs shadow-lg">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
            <Wrench className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400">{bp.name}</div>
            <div className="font-mono text-sm font-extrabold text-white">
              Màn <span className="text-amber-300">{Math.min(levelIdx + 1, totalLevels)}</span>/{totalLevels}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-mono font-bold text-emerald-300">
            Còn {attachedBars.length} thanh
          </span>
          <button
            type="button"
            disabled={disabled || levelCleared}
            onClick={() => loadLevel(levelIdx)}
            title="Xếp lại màn (phím R)"
            className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 transition active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xếp lại màn
            <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
              R
            </kbd>
          </button>
        </div>
      </div>

      <NutsBoltsBoard
        bp={bp}
        boltedHoles={boltedHoles}
        blockedHoleSet={blockedHoleSet}
        selectedHoleId={selectedHoleId}
        shakeHoleId={shakeHoleId}
        blockedWarn={blockedWarn}
        sortedAttached={sortedAttached}
        attachedBars={attachedBars}
        holeMap={holeMap}
        fallingBars={fallingBars}
        levelCleared={levelCleared}
        wonAll={wonAll}
        levelIdx={levelIdx}
        onHoleTap={handleHoleTap}
      />

      <p className="text-[11px] text-slate-400 text-center">
        Tháo ốc trên các thanh nằm phía trên trước để mở khóa lỗ/ốc bị che bên dưới; thanh hết ốc giữ sẽ tự rơi xuống!
      </p>

      {wonAll && (
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop">
          <Sparkles className="w-4 h-4" /> Hoàn thành xuất sắc toàn bộ màn Tháo Ốc!
        </div>
      )}
    </div>
  );
}

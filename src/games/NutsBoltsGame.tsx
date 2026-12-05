import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, RotateCcw, Sparkles, Wrench } from 'lucide-react';
import { createRng } from '../shared/rng';

interface NutsBoltsConfig {
  seed: number;
  levels: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

interface Props {
  config: NutsBoltsConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

interface HoleSpec {
  id: string;
  x: number;
  y: number;
  initialBolt?: boolean;
}

interface BarSpec {
  id: string;
  z: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
  angle: number; // deg
  colorIdx: number;
  holeIds: string[];
}

interface Blueprint {
  name: string;
  holes: HoleSpec[];
  bars: BarSpec[];
}

interface FallingBar {
  bar: BarSpec;
  dy: number;
  dx: number;
  vy: number;
  vx: number;
  dAngle: number;
  vAngle: number;
  opacity: number;
}

const PLANK_THEMES = [
  { top: '#eab308', mid: '#ca8a04', dark: '#713f12', border: '#fef08a' },
  { top: '#ef4444', mid: '#dc2626', dark: '#7f1d1d', border: '#fca5a5' },
  { top: '#3b82f6', mid: '#2563eb', dark: '#1e3a8a', border: '#93c5fd' },
  { top: '#10b981', mid: '#059669', dark: '#064e3b', border: '#6ee7b7' },
  { top: '#a855f7', mid: '#9333ea', dark: '#581c87', border: '#d8b4fe' },
  { top: '#f97316', mid: '#ea580c', dark: '#7c2d12', border: '#fdba74' },
  { top: '#06b6d4', mid: '#0891b2', dark: '#164e63', border: '#67e8f9' },
  { top: '#ec4899', mid: '#db2777', dark: '#831843', border: '#f9a8d4' },
];

/** Tao thanh dai bo tron 2 dau noi qua cac lo chi dinh (cho goc nghieng chinh xac den tung pixel) */
function makeBar(
  id: string,
  z: number,
  colorIdx: number,
  holes: HoleSpec[],
  p1Id: string,
  p2Id: string,
  holeIds: string[],
  overhang = 32,
  h = 34,
): BarSpec {
  const a = holes.find((q) => q.id === p1Id)!;
  const b = holes.find((q) => q.id === p2Id)!;
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const span = Math.hypot(dx, dy);
  const angle = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI) * 10) / 10;
  return {
    id,
    z,
    cx,
    cy,
    w: Math.round(span + overhang * 2),
    h,
    angle,
    colorIdx,
    holeIds,
  };
}

function makeTopSpares(count: number): HoleSpec[] {
  const xs =
    count === 2
      ? [150, 250]
      : count === 3
        ? [110, 200, 290]
        : count === 4
          ? [95, 165, 235, 305]
          : [76, 138, 200, 262, 324];
  return xs.map((x, idx) => ({ id: `t${idx + 1}`, x, y: 40 }));
}

function createBlueprint(
  name: string,
  holes: HoleSpec[],
  barDefs: Array<[string, number, number, string, string, string[], number?]>,
): Blueprint {
  const bars = barDefs.map(([id, z, col, p1, p2, holeIds, overhang]) =>
    makeBar(id, z, col, holes, p1, p2, holeIds, overhang ?? 30, 34),
  );
  return { name, holes, bars };
}

const BLUEPRINTS: Blueprint[] = [
  // BP1 (Easy): Chu X Cheo Don Gian + Thanh Khoa Che Tam
  createBlueprint(
    'Chữ X Giao Nhau',
    [
      { id: 'h0', x: 96, y: 128, initialBolt: true },
      { id: 'h1', x: 304, y: 142, initialBolt: true },
      { id: 'h2', x: 102, y: 318, initialBolt: true },
      { id: 'h3', x: 298, y: 308, initialBolt: true },
      { id: 'h4', x: 199, y: 218, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h3', ['h0', 'h4', 'h3']],
      ['b1', 2, 2, 'h0', 'h1', ['h0', 'h1']],
      ['b2', 3, 1, 'h1', 'h2', ['h1', 'h2']], // Bat cheo len h4 che oc h4 ben duoi!
      ['b3', 4, 3, 'h2', 'h3', ['h2', 'h3']],
    ],
  ),

  // BP2 (Easy/Normal): Khung Sao Nghieng 5 Thanh (b1 che h6 o tam!)
  createBlueprint(
    'Khung Sao Nghiêng',
    [
      { id: 'h0', x: 92, y: 150, initialBolt: true },
      { id: 'h1', x: 308, y: 136, initialBolt: true },
      { id: 'h2', x: 112, y: 325, initialBolt: true },
      { id: 'h3', x: 292, y: 312, initialBolt: true },
      { id: 'h4', x: 200, y: 143, initialBolt: true },
      { id: 'h5', x: 202, y: 318, initialBolt: true },
      { id: 'h6', x: 192, y: 231, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h3', ['h0', 'h6', 'h3']],
      ['b1', 2, 4, 'h1', 'h2', ['h1', 'h2']], // Che qua h6!
      ['b2', 3, 2, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b3', 4, 5, 'h2', 'h3', ['h2', 'h5', 'h3']],
      ['b4', 5, 1, 'h4', 'h5', ['h4', 'h5']],
    ],
  ),

  // BP3 (Normal): Giao Lo 6 Thanh Che Lo
  createBlueprint(
    'Giao Lộ Chồng Chéo',
    [
      { id: 'h0', x: 92, y: 128, initialBolt: true },
      { id: 'h1', x: 308, y: 136, initialBolt: true },
      { id: 'h2', x: 98, y: 326, initialBolt: true },
      { id: 'h3', x: 302, y: 316, initialBolt: true },
      { id: 'h4', x: 200, y: 132, initialBolt: true },
      { id: 'h5', x: 197, y: 227, initialBolt: true },
      { id: 'h6', x: 200, y: 321, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b1', 1, 3, 'h2', 'h3', ['h2', 'h6', 'h3']],
      ['b2', 2, 2, 'h0', 'h3', ['h0', 'h5', 'h3']],
      ['b3', 3, 6, 'h4', 'h6', ['h4', 'h6']],
      ['b4', 4, 5, 'h1', 'h2', ['h1', 'h2']],
      ['b5', 5, 1, 'h0', 'h2', ['h0', 'h2']],
    ],
  ),

  // BP4 (Normal/Medium): Luoi Kim Cuong 6 Thanh
  createBlueprint(
    'Lưới Kim Cương',
    [
      { id: 'h0', x: 200, y: 108, initialBolt: true },
      { id: 'h1', x: 86, y: 224, initialBolt: true },
      { id: 'h2', x: 314, y: 218, initialBolt: true },
      { id: 'h3', x: 196, y: 336, initialBolt: true },
      { id: 'h4', x: 143, y: 166, initialBolt: true },
      { id: 'h5', x: 257, y: 163, initialBolt: true },
      { id: 'h6', x: 200, y: 221, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h3', ['h0', 'h6', 'h3']],
      ['b1', 2, 2, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b2', 2, 4, 'h0', 'h2', ['h0', 'h5', 'h2']],
      ['b3', 3, 3, 'h1', 'h3', ['h1', 'h3']],
      ['b4', 4, 6, 'h2', 'h3', ['h2', 'h3']],
      ['b5', 5, 1, 'h1', 'h2', ['h1', 'h2']],
    ],
  ),

  // BP5 (Medium/Hard): Xoan Oc 7 Thanh Dan Xen
  createBlueprint(
    'Xoắn Ốc Bảy Thanh',
    [
      { id: 'h0', x: 96, y: 122, initialBolt: true },
      { id: 'h1', x: 288, y: 112, initialBolt: true },
      { id: 'h2', x: 312, y: 298, initialBolt: true },
      { id: 'h3', x: 112, y: 332, initialBolt: true },
      { id: 'h4', x: 192, y: 117, initialBolt: true },
      { id: 'h5', x: 300, y: 205, initialBolt: true },
      { id: 'h6', x: 212, y: 315, initialBolt: true },
      { id: 'h7', x: 104, y: 227, initialBolt: true },
      { id: 'h8', x: 204, y: 210, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b1', 1, 2, 'h1', 'h2', ['h1', 'h5', 'h2']],
      ['b2', 2, 3, 'h2', 'h3', ['h2', 'h6', 'h3']],
      ['b3', 2, 5, 'h3', 'h0', ['h3', 'h7', 'h0']],
      ['b4', 3, 4, 'h0', 'h2', ['h0', 'h8', 'h2']],
      ['b5', 4, 6, 'h4', 'h6', ['h4', 'h6']],
      ['b6', 5, 1, 'h1', 'h3', ['h1', 'h3']],
    ],
  ),

  // BP6 (Hard): Thap Nghieng 8 Thanh Chong Cheo (toi da 3 oc/thanh, 2 khoa che)
  createBlueprint(
    'Tháp Nghiêng Tám Thanh',
    [
      { id: 'h0', x: 96, y: 124, initialBolt: true },
      { id: 'h1', x: 304, y: 132, initialBolt: true },
      { id: 'h2', x: 110, y: 328, initialBolt: true },
      { id: 'h3', x: 290, y: 320, initialBolt: true },
      { id: 'h4', x: 200, y: 128, initialBolt: true },
      { id: 'h5', x: 200, y: 324, initialBolt: true },
      { id: 'h6', x: 193, y: 222, initialBolt: true },
      { id: 'h7', x: 103, y: 226, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h3', ['h0', 'h6', 'h3']],
      ['b1', 2, 2, 'h1', 'h2', ['h1', 'h2']], // Che qua h6!
      ['b2', 3, 4, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b3', 3, 6, 'h2', 'h3', ['h2', 'h5', 'h3']],
      ['b4', 4, 3, 'h4', 'h5', ['h4', 'h5']], // Che h6 lan 2!
      ['b5', 5, 5, 'h0', 'h2', ['h0', 'h7', 'h2']],
      ['b6', 6, 7, 'h7', 'h5', ['h7', 'h5']],
      ['b7', 7, 1, 'h4', 'h3', ['h4', 'h3']],
    ],
  ),

  // BP7 (Hard/Extreme): Ma Tran Dan Cheo 9 Thanh 7 Tang
  createBlueprint(
    'Ma Trận Đan Chéo',
    [
      { id: 'h0', x: 88, y: 130, initialBolt: true },
      { id: 'h1', x: 312, y: 118, initialBolt: true },
      { id: 'h2', x: 96, y: 332, initialBolt: true },
      { id: 'h3', x: 304, y: 320, initialBolt: true },
      { id: 'h4', x: 200, y: 124, initialBolt: true },
      { id: 'h5', x: 200, y: 326, initialBolt: true },
      { id: 'h6', x: 144, y: 226, initialBolt: true },
      { id: 'h7', x: 256, y: 224, initialBolt: true },
      { id: 'h8', x: 196, y: 225, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b1', 1, 2, 'h2', 'h3', ['h2', 'h5', 'h3']],
      ['b2', 2, 3, 'h0', 'h3', ['h0', 'h8', 'h3']],
      ['b3', 3, 5, 'h1', 'h2', ['h1', 'h2']],
      ['b4', 4, 4, 'h4', 'h5', ['h4', 'h5']],
      ['b5', 5, 6, 'h6', 'h7', ['h6', 'h7'], 46],
      ['b6', 6, 7, 'h0', 'h6', ['h0', 'h6'], 36],
      ['b7', 6, 3, 'h7', 'h3', ['h7', 'h3'], 36],
      ['b8', 7, 1, 'h4', 'h7', ['h4', 'h7'], 38],
    ],
  ),

  // BP8 (Extreme): Mang Nhen Muoi Thanh (2-3 oc/thanh, 7 tang chong cheo)
  createBlueprint(
    'Mạng Nhện Mười Thanh',
    [
      { id: 'h0', x: 92, y: 122, initialBolt: true },
      { id: 'h1', x: 308, y: 130, initialBolt: true },
      { id: 'h2', x: 98, y: 330, initialBolt: true },
      { id: 'h3', x: 302, y: 322, initialBolt: true },
      { id: 'h4', x: 200, y: 126, initialBolt: true },
      { id: 'h5', x: 200, y: 326, initialBolt: true },
      { id: 'h6', x: 95, y: 226, initialBolt: true },
      { id: 'h7', x: 305, y: 226, initialBolt: true },
      { id: 'h8', x: 197, y: 222, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b1', 1, 2, 'h2', 'h3', ['h2', 'h5', 'h3']],
      ['b2', 2, 4, 'h0', 'h2', ['h0', 'h6', 'h2']],
      ['b3', 2, 6, 'h1', 'h3', ['h1', 'h7', 'h3']],
      ['b4', 3, 3, 'h0', 'h3', ['h0', 'h8', 'h3']],
      ['b5', 4, 5, 'h1', 'h2', ['h1', 'h2']], // Che qua h8!
      ['b6', 5, 7, 'h4', 'h5', ['h4', 'h5']], // Che doc qua h8!
      ['b7', 6, 0, 'h6', 'h7', ['h6', 'h7']], // Che ngang qua h8!
      ['b8', 7, 2, 'h4', 'h7', ['h4', 'h7'], 34],
      ['b9', 7, 1, 'h6', 'h5', ['h6', 'h5'], 34],
    ],
  ),
];

/** Khoang cach tu diem (px, py) den doan truc trung tam cua thanh bo tron (capsule) */
function distToBarAxis(px: number, py: number, bar: BarSpec): number {
  const rad = (-bar.angle * Math.PI) / 180;
  const dx = px - bar.cx;
  const dy = py - bar.cy;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
  const coreHalf = Math.max(0, bar.w / 2 - bar.h / 2);
  const clampedX = Math.max(-coreHalf, Math.min(coreHalf, lx));
  return Math.hypot(lx - clampedX, ly);
}

/** Kiem tra lo (px, py) co bi thanh nam ben tren de len khong (dist < nua be rong thanh) */
function isPointCoveredByBar(px: number, py: number, bar: BarSpec): boolean {
  return distToBarAxis(px, py, bar) < bar.h / 2 + 2;
}

function buildSeededBlueprint(
  bp: Blueprint,
  spareCount: number,
  flipX: boolean,
  colorShift: number,
): Blueprint {
  const spares = makeTopSpares(spareCount);
  const boardHoles = bp.holes.map((h) => ({
    ...h,
    x: flipX ? 400 - h.x : h.x,
  }));
  const bars = bp.bars.map((b) => ({
    ...b,
    cx: flipX ? 400 - b.cx : b.cx,
    angle: flipX ? -b.angle : b.angle,
    colorIdx: (b.colorIdx + colorShift) % PLANK_THEMES.length,
  }));
  return { name: bp.name, holes: [...spares, ...boardHoles], bars };
}

export function NutsBoltsGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, levels: totalLevels = 3, difficulty = 'medium' } = config;

  const puzzles = useMemo(() => {
    const rng = createRng(seed);
    let poolIndices: number[];
    let spareCount = 3;
    if (difficulty === 'easy') {
      poolIndices = [0, 1];
      spareCount = 4;
    } else if (difficulty === 'normal') {
      poolIndices = [1, 2, 3];
      spareCount = 4;
    } else if (difficulty === 'medium') {
      poolIndices = [2, 3, 4];
      spareCount = 3;
    } else if (difficulty === 'hard') {
      poolIndices = [4, 5, 6];
      spareCount = 3;
    } else {
      poolIndices = [5, 6, 7];
      spareCount = 3;
    }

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

  // Physics loop cho cac thanh roi xuong ngoai man hinh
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

  // Khoang cach tu tam lo den truc thanh co layer cao hon < nua be rong thanh -> BI CHE
  const blockedHoleSet = useMemo(() => {
    const blocked = new Set<string>();
    for (const h of bp.holes) {
      const hasBolt = boltedHoles.has(h.id);
      if (!hasBolt) {
        // Lo trong bi che neu co bat ky thanh nao (khong co lo nay) nam de qua truc lo
        const covered = attachedBars.some(
          (b) => !b.holeIds.includes(h.id) && isPointCoveredByBar(h.x, h.y, b),
        );
        if (covered) blocked.add(h.id);
      } else {
        // Oc trong lo bi che neu co thanh co layer z cao hon (khong dung lo nay) nam de len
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

      // Dang chon 1 con oc va bam vao lo trong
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

      // Kiem tra nhung thanh nao het oc giu -> roi xuong mo khoa cac lo ben duoi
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
            className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 transition active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xếp lại màn
          </button>
        </div>
      </div>

      {/* Pegboard Arena */}
      <div className="relative w-full max-w-[450px] aspect-square rounded-3xl overflow-hidden border-4 border-amber-900/70 bg-gradient-to-b from-[#3f2a1d] via-[#312016] to-[#23160f] shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_2px_10px_rgba(255,215,160,0.12)]">
        {/* Subtle wood grain */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'repeating-linear-gradient(12deg, rgba(255,220,175,0.08) 0px, rgba(255,220,175,0.08) 2px, transparent 2px, transparent 14px)',
          }}
        />

        {/* Warning overlay khi bam vao lo/oc dang bi thanh khac de */}
        {blockedWarn && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full bg-amber-500 text-slate-950 font-bold text-xs shadow-xl flex items-center gap-1.5 whitespace-nowrap animate-pop pointer-events-none">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            {blockedWarn}
          </div>
        )}

        <svg viewBox="0 0 400 400" className="w-full h-full block touch-manipulation">
          <defs>
            {PLANK_THEMES.map((th, i) => (
              <linearGradient key={i} id={`plank-${i}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={th.top} />
                <stop offset="65%" stopColor={th.mid} />
                <stop offset="100%" stopColor={th.dark} />
              </linearGradient>
            ))}
            <radialGradient id="steel-bolt" cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="45%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#475569" />
            </radialGradient>
            <radialGradient id="selected-bolt" cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#ecfeff" />
              <stop offset="45%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </radialGradient>
          </defs>

          {/* 0. Top Spare Screw Tray Rail */}
          <rect
            x="60"
            y="16"
            width="280"
            height="48"
            rx="14"
            fill="#1f140d"
            stroke="#573d2c"
            strokeWidth="2"
          />

          {/* 1. Board sockets underneath */}
          {bp.holes.map((h) => (
            <g
              key={`sock-${h.id}`}
              onPointerDown={(e) => {
                e.preventDefault();
                handleHoleTap(h);
              }}
              className="cursor-pointer"
            >
              <circle cx={h.x} cy={h.y} r="14" fill="#180f0a" stroke="#644530" strokeWidth="2.5" />
              <circle cx={h.x} cy={h.y} r="8.5" fill="#0f0906" />
              {selectedHoleId && !boltedHoles.has(h.id) && !blockedHoleSet.has(h.id) && (
                <circle
                  cx={h.x}
                  cy={h.y}
                  r="16"
                  fill="rgba(34,211,238,0.18)"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                />
              )}
            </g>
          ))}

          {/* 2. Attached tilted/overlapping bars sorted strictly by z-depth */}
          {sortedAttached.map((bar) => {
            const th = PLANK_THEMES[bar.colorIdx % PLANK_THEMES.length];
            const radius = bar.h / 2;
            return (
              <g key={bar.id} style={{ filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.58))' }}>
                <g transform={`rotate(${bar.angle} ${bar.cx} ${bar.cy})`}>
                  <rect
                    x={bar.cx - bar.w / 2}
                    y={bar.cy - bar.h / 2}
                    width={bar.w}
                    height={bar.h}
                    rx={radius}
                    fill={`url(#plank-${bar.colorIdx % PLANK_THEMES.length})`}
                    stroke={th.border}
                    strokeWidth="2"
                    opacity="0.96"
                  />
                  {/* Gloss highlight along upper bar bevel */}
                  <rect
                    x={bar.cx - bar.w / 2 + 10}
                    y={bar.cy - bar.h / 2 + 4}
                    width={Math.max(12, bar.w - 20)}
                    height="5"
                    rx="2.5"
                    fill="#ffffff"
                    opacity="0.26"
                  />
                </g>

                {/* Cac lo khoan bo tron tren thanh (chi hien o nhung lo KHONG bi thanh tren che) */}
                {bar.holeIds.map((hid) => {
                  const h = holeMap.get(hid);
                  if (!h) return null;
                  const coveredAbove = attachedBars.some(
                    (up) => up.z > bar.z && !up.holeIds.includes(hid) && isPointCoveredByBar(h.x, h.y, up),
                  );
                  if (coveredAbove) return null;
                  const emptyAndOpen =
                    !boltedHoles.has(hid) && selectedHoleId !== null && !blockedHoleSet.has(hid);

                  return (
                    <g
                      key={`bar-hole-${bar.id}-${hid}`}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handleHoleTap(h);
                      }}
                      className="cursor-pointer"
                    >
                      <circle cx={h.x} cy={h.y} r="12.5" fill="#180f0a" stroke="#472f21" strokeWidth="2.5" />
                      <circle cx={h.x} cy={h.y} r="8" fill="#0b0704" />
                      {emptyAndOpen && (
                        <circle
                          cx={h.x}
                          cy={h.y}
                          r="15"
                          fill="rgba(34,211,238,0.22)"
                          stroke="#22d3ee"
                          strokeWidth="2.5"
                          strokeDasharray="4 3"
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* 3. Bolts & Tap Targets */}
          {bp.holes.map((h) => {
            const hasBolt = boltedHoles.has(h.id);
            const isBlocked = blockedHoleSet.has(h.id);
            const isSel = selectedHoleId === h.id;
            const isShaking = shakeHoleId === h.id;

            if (!hasBolt) {
              return (
                <circle
                  key={`hit-${h.id}`}
                  cx={h.x}
                  cy={h.y}
                  r="22"
                  fill="transparent"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleHoleTap(h);
                  }}
                  className={isBlocked ? 'cursor-not-allowed' : 'cursor-pointer'}
                />
              );
            }

            return (
              <g
                key={`bolt-${h.id}`}
                transform={`translate(${isShaking ? 4 : 0}, ${isSel ? -8 : 0}) scale(${isSel ? 1.15 : 1})`}
                style={{ transformOrigin: `${h.x}px ${h.y}px`, transition: 'transform 160ms ease' }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleHoleTap(h);
                }}
                className={isBlocked ? 'cursor-not-allowed' : 'cursor-pointer'}
              >
                <circle cx={h.x} cy={h.y} r="22" fill="transparent" />
                {isSel && (
                  <circle
                    cx={h.x}
                    cy={h.y}
                    r="18"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="3"
                    opacity="0.9"
                  />
                )}
                {/* Oc bi che hien thi mo (opacity 0.38) + icon khoa nho */}
                <g opacity={isBlocked ? 0.38 : 1}>
                  <circle
                    cx={h.x}
                    cy={h.y}
                    r="12.5"
                    fill={isSel ? 'url(#selected-bolt)' : 'url(#steel-bolt)'}
                    stroke={isBlocked ? '#64748b' : '#f1f5f9'}
                    strokeWidth="2"
                    style={{ filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.7))' }}
                  />
                  <line
                    x1={h.x - 5.5}
                    y1={h.y}
                    x2={h.x + 5.5}
                    y2={h.y}
                    stroke="#1e293b"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <line
                    x1={h.x}
                    y1={h.y - 5.5}
                    x2={h.x}
                    y2={h.y + 5.5}
                    stroke="#1e293b"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </g>
                {isBlocked && (
                  <g transform={`translate(${h.x + 8}, ${h.y - 12})`}>
                    <circle r="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="1" />
                    <Lock className="w-2.5 h-2.5 text-amber-400" x="-5" y="-5" width="10" height="10" />
                  </g>
                )}
              </g>
            );
          })}

          {/* 4. Falling detached bars */}
          {fallingBars.map((fb) => (
            <g
              key={`fall-${fb.bar.id}`}
              opacity={fb.opacity}
              transform={`translate(${fb.dx}, ${fb.dy}) rotate(${fb.bar.angle + fb.dAngle} ${fb.bar.cx} ${fb.bar.cy})`}
            >
              <rect
                x={fb.bar.cx - fb.bar.w / 2}
                y={fb.bar.cy - fb.bar.h / 2}
                width={fb.bar.w}
                height={fb.bar.h}
                rx={fb.bar.h / 2}
                fill={`url(#plank-${fb.bar.colorIdx % PLANK_THEMES.length})`}
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          ))}
        </svg>

        {levelCleared && !wonAll && (
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center pointer-events-none animate-pop">
            <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Tháo sạch màn {levelIdx + 1}!
            </div>
          </div>
        )}
      </div>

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

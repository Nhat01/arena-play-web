import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Eye, Search, Sparkles, XCircle } from 'lucide-react';
import { createRng } from '../shared/rng';

interface SpotDiffConfig {
  seed: number;
  levels: number;
  diffsPerLevel?: number;
  maxMistakes: number;
}

interface Props {
  config: SpotDiffConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

interface DataDiffPoint {
  name: string;
  x: number;
  y: number;
  radius: number;
}

interface DataLevelEntry {
  image_a: string;
  image_b: string;
  width: number;
  height: number;
  differences: DataDiffPoint[];
}

interface DataManifest {
  levels: DataLevelEntry[];
}

interface WrongPing {
  xPct: number;
  yPct: number;
  id: string;
}

/** Chon ngau nhien N cap tranh khac nhau tu data.json, uu tien khong trung folder lien tiep */
function pickLevelsFromManifest(
  entries: DataLevelEntry[],
  seed: number,
  count: number,
  preferredDiffs: number,
): DataLevelEntry[] {
  if (!entries.length) return [];
  const rng = createRng(seed);

  // Gom nhom theo image_a (level1, level2, level3...)
  const groups = new Map<string, DataLevelEntry[]>();
  for (const item of entries) {
    const arr = groups.get(item.image_a) ?? [];
    arr.push(item);
    groups.set(item.image_a, arr);
  }

  const groupKeys = rng.shuffle(Array.from(groups.keys()));
  const selected: DataLevelEntry[] = [];
  const usedPairs = new Set<string>();

  // Vong 1: moi folder chon toi da 1 bien the de nguoi choi gap cac canh khac nhau
  for (const key of groupKeys) {
    if (selected.length >= count) break;
    const candidates = rng.shuffle([...(groups.get(key) ?? [])]);
    // Uu tien nhe bien the co so diem gan voi preferredDiffs
    candidates.sort(
      (a, b) =>
        Math.abs(a.differences.length - preferredDiffs) -
        Math.abs(b.differences.length - preferredDiffs),
    );
    const topTie = candidates.filter(
      (c) =>
        Math.abs(c.differences.length - preferredDiffs) ===
        Math.abs(candidates[0].differences.length - preferredDiffs),
    );
    const chosen = rng.pick(topTie);
    selected.push(chosen);
    usedPairs.add(`${chosen.image_a}|${chosen.image_b}`);
  }

  // Neu totalLevels > so folder, bo sung them cac bien the modified khac chua dung
  if (selected.length < count) {
    const rest = rng.shuffle(
      entries.filter((e) => !usedPairs.has(`${e.image_a}|${e.image_b}`)),
    );
    for (const item of rest) {
      if (selected.length >= count) break;
      selected.push(item);
    }
  }

  // Neu van chua du (vi du cau hinh nhieu man hon tong so anh), quay vong co xao tron
  let guard = 0;
  while (selected.length < count && entries.length > 0 && guard < 50) {
    selected.push(entries[guard % entries.length]);
    guard++;
  }

  return selected;
}

export function SpotDiffGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const { seed, levels: requestedLevels = 3, diffsPerLevel = 5, maxMistakes = 5 } = config;

  const [manifest, setManifest] = useState<DataLevelEntry[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/spotdiff/data.json')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<DataManifest>;
      })
      .then((json) => {
        if (cancelled) return;
        setManifest(Array.isArray(json.levels) ? json.levels : []);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Không tải được dữ liệu Spot Diff');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const roundLevels = useMemo(() => {
    if (!manifest || manifest.length === 0) return [];
    return pickLevelsFromManifest(manifest, seed, requestedLevels, diffsPerLevel);
  }, [manifest, seed, requestedLevels, diffsPerLevel]);

  const totalLevels = roundLevels.length || requestedLevels;

  const [levelIdx, setLevelIdx] = useState(0);
  const [foundIndices, setFoundIndices] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [wrongPing, setWrongPing] = useState<WrongPing | null>(null);
  const [gameOver, setGameOver] = useState<'won' | 'lost' | null>(null);

  const finishedRef = useRef(false);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    setLevelIdx(0);
    setFoundIndices([]);
    setMistakes(0);
    setWrongPing(null);
    setGameOver(null);
    finishedRef.current = false;
  }, [roundLevels]);

  const current = roundLevels[levelIdx] ?? null;
  const targetInLevel = current ? current.differences.length : 0;
  const levelCleared = current !== null && targetInLevel > 0 && foundIndices.length >= targetInLevel;

  // Diem so: moi man xong = 100 diem, man dang choi cong so diem da tim
  const currentScore =
    gameOver === 'won'
      ? totalLevels * 100
      : levelCleared
        ? (levelIdx + 1) * 100
        : levelIdx * 100 + foundIndices.length;

  useEffect(() => {
    if (!current || roundLevels.length === 0) return;
    const inLevelFrac = targetInLevel > 0 ? foundIndices.length / targetInLevel : 0;
    const prog = Math.min(1, (levelIdx + inLevelFrac) / Math.max(1, totalLevels));
    onScoreRef.current(currentScore, gameOver === 'won' ? 1 : prog);
  }, [current, roundLevels.length, foundIndices.length, targetInLevel, levelIdx, totalLevels, currentScore, gameOver]);

  useEffect(() => {
    if (!levelCleared || gameOver || !current) return;
    if (levelIdx + 1 >= totalLevels) {
      if (!disabled && !finishedRef.current) {
        finishedRef.current = true;
        setGameOver('won');
        onFinishRef.current({ score: totalLevels * 100 });
      }
      return;
    }
    const id = window.setTimeout(() => {
      setLevelIdx((i) => i + 1);
      setFoundIndices([]);
      setWrongPing(null);
    }, 650);
    return () => window.clearTimeout(id);
  }, [levelCleared, levelIdx, totalLevels, gameOver, disabled, current]);

  const handleSvgTap = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!current || disabled || gameOver || levelCleared || finishedRef.current) return;
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      const w = current.width || 1200;
      const h = current.height || 896;
      const x = ((e.clientX - rect.left) / rect.width) * w;
      const y = ((e.clientY - rect.top) / rect.height) * h;

      // Cho phep bien do cham rong hon mot chut de de bam tren man hinh dien thoai
      const hitIdx = current.differences.findIndex((d, i) => {
        if (foundIndices.includes(i)) return false;
        return Math.hypot(x - d.x, y - d.y) <= d.radius + 22;
      });

      if (hitIdx >= 0) {
        setFoundIndices((prev) => [...prev, hitIdx]);
        return;
      }

      const pingKey = `${Date.now()}`;
      setWrongPing({
        xPct: (x / w) * 100,
        yPct: (y / h) * 100,
        id: pingKey,
      });
      window.setTimeout(() => setWrongPing((cur) => (cur?.id === pingKey ? null : cur)), 550);

      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
      if (nextMistakes >= maxMistakes && !finishedRef.current) {
        finishedRef.current = true;
        setGameOver('lost');
        const scoreAtLoss = levelIdx * 100 + foundIndices.length;
        onFinishRef.current({ score: scoreAtLoss });
      }
    },
    [current, disabled, gameOver, levelCleared, foundIndices, mistakes, maxMistakes, levelIdx],
  );

  if (loadError) {
    return (
      <div className="p-8 text-center text-rose-300 flex flex-col items-center gap-2 text-sm">
        <AlertCircle className="w-8 h-8" />
        <div>Không thể tải bộ ảnh Spot the Difference: {loadError}</div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="p-10 text-center text-slate-300 text-sm">
        Đang tải bộ ảnh 3D Spot the Difference...
      </div>
    );
  }

  const vw = current.width || 1200;
  const vh = current.height || 896;
  const folderName = current.image_a.split('/')[0]?.toUpperCase() || `MÀN ${levelIdx + 1}`;

  const renderPanel = (modified: boolean) => {
    const imgSrc = `/spotdiff/${modified ? current.image_b : current.image_a}`;
    return (
      <div
        className={`relative rounded-xl sm:rounded-2xl overflow-hidden border-2 border-slate-700/80 bg-slate-950 shadow-2xl ${
          wrongPing ? 'animate-shake' : ''
        }`}
      >
        <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 z-10 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-sm border border-slate-700 text-[10px] sm:text-[11px] font-bold text-slate-200 pointer-events-none">
          {modified ? 'Ảnh B (Khác biệt)' : 'Ảnh A (Bản gốc)'}
        </div>

        <div className="relative w-full" style={{ aspectRatio: `${vw} / ${vh}` }}>
          <svg
            viewBox={`0 0 ${vw} ${vh}`}
            onPointerDown={handleSvgTap}
            className="w-full h-full block touch-manipulation cursor-crosshair select-none"
          >
            <image href={imgSrc} x="0" y="0" width={vw} height={vh} preserveAspectRatio="none" />

            {/* Khoanh vong xanh dong thoi tren ca 2 anh */}
            {foundIndices.map((idx) => {
              const d = current.differences[idx];
              if (!d) return null;
              return (
                <g key={`${d.name}-${idx}`} className="pointer-events-none">
                  <circle
                    cx={d.x}
                    cy={d.y}
                    r={Math.max(32, d.radius)}
                    fill="rgba(16,185,129,0.16)"
                    stroke="#34d399"
                    strokeWidth="8"
                  />
                </g>
              );
            })}
          </svg>

          {wrongPing && (
            <div
              style={{ left: `${wrongPing.xPct}%`, top: `${wrongPing.yPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 border-rose-400 bg-rose-500/35 flex items-center justify-center text-white font-bold text-sm pointer-events-none"
            >
              ✕
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center gap-2.5 sm:gap-3 p-2 sm:p-4 select-none">
      {/* HUD */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-900/90 border border-slate-800 px-3 py-2 text-xs shadow-lg">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
            <Search className="w-4 h-4 text-cyan-300" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 leading-tight">{folderName}</div>
            <div className="font-mono text-xs sm:text-sm font-extrabold text-white">
              Màn <span className="text-cyan-300">{Math.min(levelIdx + 1, totalLevels)}</span>/{totalLevels}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="px-2 sm:px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-mono font-bold text-emerald-300 flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> {foundIndices.length}/{targetInLevel}
          </span>
          <span
            className={`px-2 sm:px-2.5 py-1 rounded-xl font-mono font-bold border ${
              mistakes >= maxMistakes - 1
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                : 'bg-slate-950 border-slate-800 text-slate-300'
            }`}
          >
            Sai: {mistakes}/{maxMistakes}
          </span>
        </div>
      </div>

      {/* Dual Real 3D Scenes */}
      <div className="relative w-full grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3">
        {renderPanel(false)}
        {renderPanel(true)}

        {levelCleared && !gameOver && (
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] rounded-2xl flex items-center justify-center pointer-events-none animate-pop z-20">
            <div className="px-4 py-2 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-2xl flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Tìm đủ điểm màn {levelIdx + 1}!
            </div>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-4 text-center z-30">
            {gameOver === 'won' ? (
              <>
                <Sparkles className="w-10 h-10 text-emerald-400 mb-2" />
                <div className="text-lg font-extrabold text-emerald-300">Mắt đại bàng 3D!</div>
                <div className="text-xs text-slate-300 mt-1">
                  Bạn đã hoàn thành xuất sắc toàn bộ {totalLevels} màn chơi!
                </div>
              </>
            ) : (
              <>
                <XCircle className="w-10 h-10 text-rose-400 mb-2" />
                <div className="text-lg font-extrabold text-rose-300">Hết lượt bấm nhầm!</div>
                <div className="text-xs text-slate-300 mt-1">
                  Qua được {levelIdx}/{totalLevels} màn (tìm thấy {foundIndices.length} điểm ở màn hiện tại).
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        So sánh hai bức ảnh 3D rồi chạm thẳng vào các chi tiết khác nhau (trên Ảnh A hoặc Ảnh B đều được). Tối đa sai {maxMistakes} lần!
      </p>
    </div>
  );
}

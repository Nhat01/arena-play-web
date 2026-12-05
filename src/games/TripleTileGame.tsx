import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Layers, Sparkles, XCircle } from 'lucide-react';
import { createRng } from '../shared/rng';

interface TripleTileConfig {
  seed: number;
  totalTriplets: number;
  kinds: number;
  totalTiles: number;
}

interface Props {
  config: TripleTileConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

interface TileSymbol {
  id: number;
  emoji: string;
  label: string;
  tint: string;
  ring: string;
}

interface BoardTile {
  id: number;
  kind: number;
  x: number;
  y: number;
  z: number;
}

interface DockTile {
  id: number;
  kind: number;
}

const SYMBOLS: TileSymbol[] = [
  { id: 0, emoji: '🍓', label: 'Dâu', tint: '#ffe4e6', ring: '#fb7185' },
  { id: 1, emoji: '🍊', label: 'Cam', tint: '#ffedd5', ring: '#fb923c' },
  { id: 2, emoji: '🍋', label: 'Chanh', tint: '#fef9c3', ring: '#eab308' },
  { id: 3, emoji: '🥝', label: 'Kiwi', tint: '#ecfccb', ring: '#84cc16' },
  { id: 4, emoji: '🫐', label: 'Việt quất', tint: '#dbeafe', ring: '#3b82f6' },
  { id: 5, emoji: '🍇', label: 'Nho', tint: '#f3e8ff', ring: '#a855f7' },
  { id: 6, emoji: '🍉', label: 'Dưa hấu', tint: '#dcfce7', ring: '#22c55e' },
  { id: 7, emoji: '🍑', label: 'Đào', tint: '#fce7f3', ring: '#ec4899' },
  { id: 8, emoji: '🍍', label: 'Dứa', tint: '#fef3c7', ring: '#f59e0b' },
  { id: 9, emoji: '🍒', label: 'Cherry', tint: '#ffe4e6', ring: '#e11d48' },
  { id: 10, emoji: '🥥', label: 'Dừa', tint: '#f1f5f9', ring: '#64748b' },
  { id: 11, emoji: '🥑', label: 'Bơ', tint: '#d1fae5', ring: '#10b981' },
  { id: 12, emoji: '🥕', label: 'Cà rốt', tint: '#ffedd5', ring: '#ea580c' },
  { id: 13, emoji: '🌽', label: 'Bắp', tint: '#fef08a', ring: '#ca8a04' },
  { id: 14, emoji: '🍄', label: 'Nấm', tint: '#fee2e2', ring: '#ef4444' },
  { id: 15, emoji: '🌸', label: 'Hoa anh đào', tint: '#fce7f3', ring: '#f472b6' },
  { id: 16, emoji: '💎', label: 'Kim cương', tint: '#cffafe', ring: '#06b6d4' },
  { id: 17, emoji: '⭐', label: 'Ngôi sao', tint: '#fef9c3', ring: '#facc15' },
];

const DOCK_CAPACITY = 7;

interface SlotCoord {
  x: number;
  y: number;
  z: number;
}

function generateLayout(totalTiles: number, seed: number, kinds: number): BoardTile[] {
  const rng = createRng(seed);
  const cols = 6;
  const rows = 5;
  const coords: SlotCoord[] = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      coords.push({ x, y, z: 0 });
    }
  }
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols - 1; x++) {
      coords.push({ x: x + 0.5, y: y + 0.5, z: 1 });
    }
  }
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      coords.push({ x, y, z: 2 });
    }
  }
  for (let y = 1; y < rows - 2; y++) {
    for (let x = 1; x < cols - 2; x++) {
      coords.push({ x: x + 0.5, y: y + 0.5, z: 3 });
    }
  }
  for (let y = 1; y <= 2; y++) {
    for (let x = 2; x <= 3; x++) {
      coords.push({ x, y, z: 4 });
    }
  }

  const byLayer: Record<number, SlotCoord[]> = {};
  for (const c of coords) {
    if (!byLayer[c.z]) byLayer[c.z] = [];
    byLayer[c.z].push(c);
  }

  const orderedSlots: SlotCoord[] = [];
  for (let z = 0; z <= 4; z++) {
    const layerSlots = byLayer[z] ?? [];
    rng.shuffle(layerSlots);
    if (z === 0) {
      layerSlots.sort((a, b) => {
        const da = Math.abs(a.x - 2.5) + Math.abs(a.y - 2);
        const db = Math.abs(b.x - 2.5) + Math.abs(b.y - 2);
        return da - db;
      });
    }
    for (const s of layerSlots) orderedSlots.push(s);
  }

  const pickedSlots = orderedSlots.slice(0, Math.min(totalTiles, orderedSlots.length));
  while (pickedSlots.length < totalTiles) {
    const extraLayer = Math.floor(pickedSlots.length / 30);
    const idx = pickedSlots.length % 30;
    pickedSlots.push({
      x: (idx % cols) + (extraLayer % 2 === 1 ? 0.25 : 0),
      y: Math.floor(idx / cols) + (extraLayer % 2 === 1 ? 0.25 : 0),
      z: extraLayer,
    });
  }

  const tripletCount = Math.floor(totalTiles / 3);
  const activeKinds = Math.max(3, Math.min(SYMBOLS.length, kinds));
  const kindPool: number[] = [];
  const shuffledKindIndices = rng
    .shuffle(Array.from({ length: SYMBOLS.length }, (_, i) => i))
    .slice(0, activeKinds);

  for (let t = 0; t < tripletCount; t++) {
    const kind = shuffledKindIndices[t % activeKinds];
    kindPool.push(kind, kind, kind);
  }
  while (kindPool.length < pickedSlots.length) {
    kindPool.push(shuffledKindIndices[0]);
  }
  rng.shuffle(kindPool);

  return pickedSlots.map((slot, i) => ({
    id: i + 1,
    kind: kindPool[i],
    x: slot.x,
    y: slot.y,
    z: slot.z,
  }));
}

function isTileBlocked(tile: BoardTile, allTiles: BoardTile[]): boolean {
  for (const other of allTiles) {
    if (other.z > tile.z && Math.abs(other.x - tile.x) < 0.85 && Math.abs(other.y - tile.y) < 0.85) {
      return true;
    }
  }
  return false;
}

export function TripleTileGame({ config, disabled, onScoreChange, onFinish }: Props) {
  const totalTriplets = Math.max(6, config.totalTriplets || 18);
  const totalTiles = totalTriplets * 3;
  const kinds = Math.max(4, Math.min(SYMBOLS.length, config.kinds || 10));

  const [board, setBoard] = useState<BoardTile[]>(() => generateLayout(totalTiles, config.seed || 1, kinds));
  const [dock, setDock] = useState<DockTile[]>([]);
  const [clearedTriplets, setClearedTriplets] = useState(0);
  const [matchFlashKind, setMatchFlashKind] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState<'won' | 'lost' | null>(null);

  // Refs dong bo tuc thi de bam lien tiep nhanh khong bao gio bi nuot/lag click
  const boardRef = useRef<BoardTile[]>(board);
  const dockRef = useRef<DockTile[]>(dock);
  const clearedRef = useRef<number>(clearedTriplets);
  const finishedRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);
  const onScoreRef = useRef(onScoreChange);
  onScoreRef.current = onScoreChange;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const fresh = generateLayout(totalTiles, config.seed || 1, kinds);
    boardRef.current = fresh;
    dockRef.current = [];
    clearedRef.current = 0;
    finishedRef.current = false;
    setBoard(fresh);
    setDock([]);
    setClearedTriplets(0);
    setMatchFlashKind(null);
    setGameOver(null);
    onScoreRef.current(0, 0);
  }, [config.seed, totalTiles, kinds]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const blockedSet = useMemo(() => {
    const set = new Set<number>();
    for (const tile of board) {
      if (isTileBlocked(tile, board)) set.add(tile.id);
    }
    return set;
  }, [board]);

  const sortedBoard = useMemo(() => {
    return [...board].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  }, [board]);

  const handleTilePick = useCallback(
    (tileId: number) => {
      if (disabled || finishedRef.current) return;
      const curBoard = boardRef.current;
      const curDock = dockRef.current;
      if (curDock.length >= DOCK_CAPACITY) return;

      const tile = curBoard.find((t) => t.id === tileId);
      if (!tile || isTileBlocked(tile, curBoard)) return;

      const remainingBoard = curBoard.filter((t) => t.id !== tileId);
      const nextDock = [...curDock];
      let insertIdx = nextDock.length;
      for (let i = nextDock.length - 1; i >= 0; i--) {
        if (nextDock[i].kind === tile.kind) {
          insertIdx = i + 1;
          break;
        }
      }
      nextDock.splice(insertIdx, 0, { id: tile.id, kind: tile.kind });

      // Xoa bo 3 ngay lap tuc tren state logic de khong chan cac cu cham tiep theo
      const sameKindItems = nextDock.filter((d) => d.kind === tile.kind);
      if (sameKindItems.length >= 3) {
        const removeIds = new Set(sameKindItems.slice(0, 3).map((m) => m.id));
        const prunedDock = nextDock.filter((d) => !removeIds.has(d.id));
        const nextCleared = clearedRef.current + 1;
        const pct = Math.min(100, Math.round((nextCleared / totalTriplets) * 100));

        boardRef.current = remainingBoard;
        dockRef.current = prunedDock;
        clearedRef.current = nextCleared;

        setBoard(remainingBoard);
        setDock(prunedDock);
        setClearedTriplets(nextCleared);
        setMatchFlashKind(tile.kind);
        if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => setMatchFlashKind(null), 320);

        onScoreRef.current(nextCleared, pct);

        if (nextCleared >= totalTriplets || (remainingBoard.length === 0 && prunedDock.length === 0)) {
          finishedRef.current = true;
          setGameOver('won');
          onFinishRef.current({ score: nextCleared });
        }
        return;
      }

      boardRef.current = remainingBoard;
      dockRef.current = nextDock;
      setBoard(remainingBoard);
      setDock(nextDock);

      if (nextDock.length >= DOCK_CAPACITY) {
        finishedRef.current = true;
        setGameOver('lost');
        onScoreRef.current(
          clearedRef.current,
          Math.min(100, Math.round((clearedRef.current / totalTriplets) * 100)),
        );
        onFinishRef.current({ score: clearedRef.current });
      }
    },
    [disabled, totalTriplets],
  );

  const pctLeft = (x: number) => `${(x / 6) * 100}%`;
  const pctTop = (y: number, z: number) => `calc(${(y / 5) * 100}% - ${z * 4}px)`;

  const remainingTiles = board.length;
  const pct = Math.min(100, Math.round((clearedTriplets / totalTriplets) * 100));
  const flashSym = matchFlashKind != null ? SYMBOLS[matchFlashKind] : null;

  return (
    <div className="flex flex-col items-center gap-3.5 p-3 sm:p-5 w-full max-w-[540px] mx-auto select-none">
      {/* Header HUD */}
      <div className="w-full flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-2xl px-3.5 py-2 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500/20 to-emerald-500/20 border border-amber-400/30 flex items-center justify-center">
            <Layers className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-medium">Bộ 3 đã ăn</div>
            <div className="text-base font-extrabold text-white leading-tight tabular-nums">
              {clearedTriplets} <span className="text-slate-500 text-xs font-semibold">/ {totalTriplets}</span>
            </div>
          </div>
        </div>

        <div className="flex-1 max-w-[165px] mx-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1 font-medium">
            <span>Còn {remainingTiles} ô</span>
            <span className="text-emerald-300 font-bold">{pct}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="text-right">
          <div className="text-[11px] text-slate-400 font-medium">Khay chờ</div>
          <div
            className={`text-sm font-extrabold tabular-nums ${
              dock.length >= 6 ? 'text-rose-400 animate-pulse' : dock.length >= 4 ? 'text-amber-300' : 'text-emerald-300'
            }`}
          >
            {dock.length}/{DOCK_CAPACITY}
          </div>
        </div>
      </div>

      {/* Borderless Emerald Tabletop Stage (khong long 2 khung chong cheo) */}
      <div
        className="relative w-full aspect-[6/5] max-w-[440px] rounded-2xl p-2 sm:p-3 bg-gradient-to-b from-[#132c25]/85 via-[#0d201b]/75 to-transparent overflow-visible"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(167,243,208,0.16) 1px, transparent 0)',
          backgroundSize: '18px 18px',
        }}
      >
        <div className="relative w-full h-full">
          {sortedBoard.map((tile) => {
            const sym = SYMBOLS[tile.kind] ?? SYMBOLS[0];
            const blocked = blockedSet.has(tile.id);
            return (
              <button
                key={tile.id}
                type="button"
                disabled={blocked || disabled || !!gameOver}
                onPointerDown={(e) => {
                  if (blocked || disabled || gameOver) return;
                  e.preventDefault();
                  handleTilePick(tile.id);
                }}
                aria-label={sym.label}
                style={{
                  left: pctLeft(tile.x),
                  top: pctTop(tile.y, tile.z),
                  width: '15.6%',
                  height: '18.6%',
                  zIndex: 10 + tile.z * 10 + Math.round(tile.y),
                  boxShadow: blocked
                    ? '0 4px 0 #334155, 0 8px 12px rgba(0,0,0,0.55)'
                    : '0 5px 0 #c5bba9, 0 9px 18px rgba(0,0,0,0.6), inset 0 1px 0 #ffffff',
                }}
                className={`absolute rounded-xl flex flex-col items-center justify-center touch-manipulation border transition-transform duration-75 ${
                  blocked
                    ? 'bg-gradient-to-b from-slate-600 to-slate-700 border-slate-500/70 cursor-not-allowed brightness-[0.5] saturate-[0.65]'
                    : 'bg-gradient-to-b from-[#fffef9] via-[#fbf6ec] to-[#ece3d2] border-amber-100/90 hover:brightness-105 active:scale-95 active:translate-y-0.5 cursor-pointer'
                }`}
              >
                <div
                  className="w-[82%] h-[80%] rounded-lg flex items-center justify-center relative overflow-hidden pointer-events-none"
                  style={{
                    backgroundColor: blocked ? 'rgba(15,23,42,0.28)' : sym.tint,
                  }}
                >
                  {!blocked && (
                    <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/55 to-transparent" />
                  )}
                  <span className="text-[clamp(1.2rem,4.6vw,2rem)] leading-none drop-shadow-sm relative z-10">
                    {sym.emoji}
                  </span>
                </div>
              </button>
            );
          })}

          {gameOver && (
            <div className="absolute inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center gap-2 p-4 text-center rounded-2xl">
              {gameOver === 'won' ? (
                <>
                  <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                  <div className="text-xl font-black text-emerald-300">Hoàn thành xuất sắc!</div>
                  <div className="text-xs text-slate-300">
                    Bạn đã dọn sạch {clearedTriplets} bộ 3 ô trên bàn cờ.
                  </div>
                </>
              ) : (
                <>
                  <XCircle className="w-12 h-12 text-rose-400" />
                  <div className="text-xl font-black text-rose-300">Khay chờ bị đầy!</div>
                  <div className="text-xs text-slate-300">
                    Điểm của bạn: <span className="font-bold text-white">{clearedTriplets}</span>/{totalTriplets} bộ.
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 7-Slot Holding Dock */}
      <div
        className={`relative w-full max-w-[440px] rounded-2xl p-2 bg-gradient-to-b from-amber-950/85 to-stone-950 border-2 shadow-xl transition-colors ${
          flashSym
            ? 'border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.45)]'
            : dock.length >= 6
              ? 'border-rose-500/80 shadow-[0_0_22px_rgba(244,63,94,0.35)]'
              : 'border-amber-700/70'
        }`}
      >
        {flashSym && (
          <div className="absolute -top-6 left-1/2 px-3 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 shadow-lg pointer-events-none animate-float-badge z-30">
            <Sparkles className="w-3 h-3" /> +1 bộ {flashSym.emoji}
          </div>
        )}

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: DOCK_CAPACITY }, (_, idx) => {
            const item = dock[idx];
            const sym = item ? SYMBOLS[item.kind] ?? SYMBOLS[0] : null;

            return (
              <div
                key={idx}
                className={`aspect-square rounded-xl flex items-center justify-center transition-all duration-150 ${
                  item
                    ? 'bg-gradient-to-b from-[#fffef9] to-[#ece3d2] border border-amber-200 shadow-[0_3px_0_#c5bba9,0_4px_8px_rgba(0,0,0,0.4)]'
                    : 'bg-black/40 border border-amber-800/45 shadow-inner'
                }`}
              >
                {sym && item && (
                  <div
                    key={item.id}
                    className="w-[82%] h-[82%] rounded-lg flex items-center justify-center animate-ball-spawn"
                    style={{
                      backgroundColor: sym.tint,
                    }}
                  >
                    <span className="text-[clamp(1.05rem,4vw,1.6rem)] leading-none">{sym.emoji}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Chạm nhanh các ô sáng (không bị che phía trên) để gom đủ 3 ô giống nhau — không lo đầy khay 7 ô!
      </p>
    </div>
  );
}

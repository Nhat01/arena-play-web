import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, Grid, Layers, RotateCcw, Sparkles, Undo2 } from 'lucide-react';
import { createRng } from '../shared/rng';
import { JIGSAW_PRESETS } from './jigsawPresets';

interface JigsawConfig {
  seed: number;
  rows: number;
  cols: number;
  image: string | null;
  totalPieces: number;
}

interface Props {
  config: JigsawConfig;
  startAt: number;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

const CELL = 100;
const TAB = 26;
const BOX = CELL + TAB * 2; // 152
const SNAP_DIST = 34; // nguong hut lien ket cac manh (don vi board)
const FRAME_SNAP = 18; // hut nhe vao khung khi keo gan mep khung

interface PieceDef {
  id: number;
  r: number;
  c: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
  path: string;
  isEdge: boolean;
}

interface PlacedPiece {
  x: number; // toa do goc tren-trai o vuong core trong he don vi board (0..cols*CELL)
  y: number;
  groupId: number;
}

function appendEdge(parts: string[], x1: number, y1: number, x2: number, y2: number, dir: number) {
  if (dir === 0) {
    parts.push(`L ${x2} ${y2}`);
    return;
  }
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = uy * dir * TAB;
  const ny = -ux * dir * TAB;

  const pt = (t: number, h: number) => {
    const px = x1 + dx * t + nx * h;
    const py = y1 + dy * t + ny * h;
    return `${px.toFixed(2)} ${py.toFixed(2)}`;
  };

  parts.push(`L ${pt(0.34, 0)}`);
  parts.push(`C ${pt(0.42, 0)}, ${pt(0.36, 0.34)}, ${pt(0.33, 0.60)}`);
  parts.push(`C ${pt(0.29, 0.96)}, ${pt(0.71, 0.96)}, ${pt(0.67, 0.60)}`);
  parts.push(`C ${pt(0.64, 0.34)}, ${pt(0.58, 0)}, ${pt(0.66, 0)}`);
  parts.push(`L ${x2} ${y2}`);
}

function buildPiecePath(top: number, right: number, bottom: number, left: number): string {
  const x0 = TAB;
  const y0 = TAB;
  const x1 = TAB + CELL;
  const y1 = TAB + CELL;
  const parts = [`M ${x0} ${y0}`];
  appendEdge(parts, x0, y0, x1, y0, top);
  appendEdge(parts, x1, y0, x1, y1, right);
  appendEdge(parts, x1, y1, x0, y1, bottom);
  appendEdge(parts, x0, y1, x0, y0, left);
  parts.push('Z');
  return parts.join(' ');
}

function PieceSvg({
  piece,
  rows,
  cols,
  imageUrl,
  uid,
  scope,
  className = '',
  highlight = false,
  linked = false,
}: {
  piece: PieceDef;
  rows: number;
  cols: number;
  imageUrl: string;
  uid: string;
  scope: string;
  className?: string;
  highlight?: boolean;
  linked?: boolean;
}) {
  const clipId = `jp-${uid}-${scope}-${piece.id}`;
  return (
    <svg viewBox={`0 0 ${BOX} ${BOX}`} className={`overflow-visible select-none ${className}`}>
      <defs>
        <clipPath id={clipId}>
          <path d={piece.path} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width={BOX} height={BOX} fill="#0f172a" />
        <image
          href={imageUrl}
          x={TAB - piece.c * CELL}
          y={TAB - piece.r * CELL}
          width={cols * CELL}
          height={rows * CELL}
          preserveAspectRatio="xMidYMid slice"
        />
      </g>
      <path
        d={piece.path}
        fill="none"
        stroke={highlight ? '#22d3ee' : linked ? 'rgba(52, 211, 153, 0.45)' : 'rgba(255,255,255,0.38)'}
        strokeWidth={highlight ? 3.5 : 1.4}
      />
    </svg>
  );
}

export function JigsawGame({ config, startAt, disabled, onScoreChange, onFinish }: Props) {
  const { seed, rows, cols, totalPieces } = config;
  const uid = useId().replace(/:/g, '');
  const effectiveSeed = useMemo(() => ((seed ^ (startAt >>> 0)) >>> 0) || 1, [seed, startAt]);

  const imageUrl = useMemo(() => {
    if (config.image) return config.image;
    const rng = createRng(effectiveSeed);
    return rng.pick(JIGSAW_PRESETS).url;
  }, [config.image, effectiveSeed]);

  const { pieces, shuffledIds } = useMemo(() => {
    const rng = createRng(effectiveSeed);
    const hEdges = Array.from({ length: Math.max(0, rows - 1) }, () =>
      Array.from({ length: cols }, () => (rng.next() < 0.5 ? 1 : -1)),
    );
    const vEdges = Array.from({ length: rows }, () =>
      Array.from({ length: Math.max(0, cols - 1) }, () => (rng.next() < 0.5 ? 1 : -1)),
    );

    const list: PieceDef[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const top = r === 0 ? 0 : -hEdges[r - 1][c];
        const bottom = r === rows - 1 ? 0 : hEdges[r][c];
        const left = c === 0 ? 0 : -vEdges[r][c - 1];
        const right = c === cols - 1 ? 0 : vEdges[r][c];
        const id = r * cols + c;
        list.push({
          id,
          r,
          c,
          top,
          right,
          bottom,
          left,
          path: buildPiecePath(top, right, bottom, left),
          isEdge: r === 0 || r === rows - 1 || c === 0 || c === cols - 1,
        });
      }
    }
    return { pieces: list, shuffledIds: rng.shuffle(list.map((p) => p.id)) };
  }, [effectiveSeed, rows, cols]);

  // Cac manh dang nam tren ban choi tu do (khong khoa vi tri co dinh)
  const [boardPieces, setBoardPieces] = useState<Record<number, PlacedPiece>>({});
  const [trayOrder, setTrayOrder] = useState<number[]>(shuffledIds);
  const [trayFilter, setTrayFilter] = useState<'all' | 'edge'>('all');
  const [showGhost, setShowGhost] = useState(false);
  const [showRefModal, setShowRefModal] = useState(false);
  const [zOrder, setZOrder] = useState<number[]>([]);
  const [snapFlashGroup, setSnapFlashGroup] = useState<number | null>(null);

  const nextGroupIdRef = useRef(1);
  const frameRef = useRef<HTMLDivElement>(null);

  // Dragging state: co the keo 1 manh tu khay hoac ca cum manh dang lien ket tren ban
  const [dragState, setDragState] = useState<{
    source: 'tray' | 'board';
    pieceIds: number[];
    anchorId: number;
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
    grabOffsetX: number; // px tu tam manh neo den con tro
    grabOffsetY: number;
    cellPx: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    setBoardPieces({});
    setTrayOrder(shuffledIds);
    setZOrder([]);
    nextGroupIdRef.current = 1;
  }, [shuffledIds]);

  // Tinh cac cum lien ket va tien do
  const { groupSizes, linkedPiecesCount, largestClusterSize } = useMemo(() => {
    const sizes = new Map<number, number>();
    for (const st of Object.values(boardPieces)) {
      sizes.set(st.groupId, (sizes.get(st.groupId) ?? 0) + 1);
    }
    let linked = 0;
    let maxSize = 0;
    for (const sz of sizes.values()) {
      if (sz >= 2) linked += sz;
      if (sz > maxSize) maxSize = sz;
    }
    return { groupSizes: sizes, linkedPiecesCount: linked, largestClusterSize: maxSize };
  }, [boardPieces]);

  const isCompleted = largestClusterSize === totalPieces;
  const currentScore = isCompleted ? totalPieces : Math.min(totalPieces - 1, linkedPiecesCount);

  useEffect(() => {
    onScoreChange(currentScore, currentScore / totalPieces);
    if (isCompleted && !disabled) {
      onFinish({ score: totalPieces });
    }
  }, [currentScore, isCompleted, totalPieces, disabled, onScoreChange, onFinish]);

  const getCellPx = useCallback(() => {
    const rect = frameRef.current?.getBoundingClientRect();
    return rect ? rect.width / cols : 80;
  }, [cols]);

  // Chuyen toa do client -> toa do don vi board (0..cols*CELL, 0..rows*CELL)
  const clientToBoard = useCallback(
    (clientX: number, clientY: number) => {
      const rect = frameRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const x = ((clientX - rect.left) / rect.width) * (cols * CELL);
      const y = ((clientY - rect.top) / rect.height) * (rows * CELL);
      return { x, y, rect };
    },
    [cols, rows],
  );

  // Thả mảnh/cụm mảnh lên bàn và tự kiểm tra liên kết với các mảnh hàng xóm
  const dropClusterOnBoard = useCallback(
    (
      pieceIds: number[],
      anchorId: number,
      anchorBoardX: number,
      anchorBoardY: number,
    ) => {
      setBoardPieces((prev) => {
        const next: Record<number, PlacedPiece> = { ...prev };
        const anchorOrig = prev[anchorId];

        // Tinh toa do moi cho tung manh trong cum dang keo
        const movingSet = new Set(pieceIds);
        const placedCluster: Record<number, { x: number; y: number }> = {};

        for (const id of pieceIds) {
          if (anchorOrig && prev[id]) {
            placedCluster[id] = {
              x: anchorBoardX + (prev[id].x - anchorOrig.x),
              y: anchorBoardY + (prev[id].y - anchorOrig.y),
            };
          } else {
            placedCluster[id] = { x: anchorBoardX, y: anchorBoardY };
          }
        }

        // Gioi han nhe trong vung ban lam viec (cho phep dat thoai mai ca ben ngoai mep khung mot chut)
        const margin = CELL * 0.9;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const pos of Object.values(placedCluster)) {
          minX = Math.min(minX, pos.x);
          maxX = Math.max(maxX, pos.x + CELL);
          minY = Math.min(minY, pos.y);
          maxY = Math.max(maxY, pos.y + CELL);
        }
        let clampDx = 0;
        let clampDy = 0;
        if (minX < -margin) clampDx = -margin - minX;
        else if (maxX > cols * CELL + margin) clampDx = cols * CELL + margin - maxX;
        if (minY < -margin) clampDy = -margin - minY;
        else if (maxY > rows * CELL + margin) clampDy = rows * CELL + margin - maxY;

        for (const id of pieceIds) {
          placedCluster[id].x += clampDx;
          placedCluster[id].y += clampDy;
        }

        // Kiem tra lien ket voi cac manh hang xom da co tren ban
        let targetGroupId = anchorOrig ? anchorOrig.groupId : nextGroupIdRef.current++;
        let shiftX = 0;
        let shiftY = 0;
        const groupsToMerge = new Set<number>([targetGroupId]);

        for (const id of pieceIds) {
          const p = pieces[id];
          const pos = placedCluster[id];
          const neighbors = [
            p.r > 0 ? (p.r - 1) * cols + p.c : -1,
            p.r < rows - 1 ? (p.r + 1) * cols + p.c : -1,
            p.c > 0 ? p.r * cols + (p.c - 1) : -1,
            p.c < cols - 1 ? p.r * cols + (p.c + 1) : -1,
          ];
          for (const nid of neighbors) {
            if (nid < 0 || movingSet.has(nid)) continue;
            const nPlaced = next[nid];
            if (!nPlaced) continue;
            const np = pieces[nid];
            const idealX = nPlaced.x + (p.c - np.c) * CELL;
            const idealY = nPlaced.y + (p.r - np.r) * CELL;
            const dist = Math.hypot(pos.x + shiftX - idealX, pos.y + shiftY - idealY);
            const alreadySnapped = groupsToMerge.size > 1;
            if (dist <= (alreadySnapped ? 4 : SNAP_DIST)) {
              if (!alreadySnapped) {
                shiftX = idealX - pos.x;
                shiftY = idealY - pos.y;
                targetGroupId = nPlaced.groupId;
              }
              groupsToMerge.add(nPlaced.groupId);
            }
          }
        }

        // Neu chua dinh vao manh nao nhung dat gan vi tri khung thi hut nhe vao luoi khung
        if (groupsToMerge.size === 1) {
          const anchorPos = placedCluster[anchorId];
          const ap = pieces[anchorId];
          const frameX = ap.c * CELL;
          const frameY = ap.r * CELL;
          if (Math.hypot(anchorPos.x - frameX, anchorPos.y - frameY) <= FRAME_SNAP) {
            shiftX = frameX - anchorPos.x;
            shiftY = frameY - anchorPos.y;
          }
        }

        // Ap dung vi tri & gop cum
        for (const id of pieceIds) {
          next[id] = {
            x: placedCluster[id].x + shiftX,
            y: placedCluster[id].y + shiftY,
            groupId: targetGroupId,
          };
        }

        if (groupsToMerge.size > 1) {
          for (const [eidStr, est] of Object.entries(next)) {
            if (groupsToMerge.has(est.groupId)) {
              next[Number(eidStr)] = { ...est, groupId: targetGroupId };
            }
          }
          setSnapFlashGroup(targetGroupId);
          setTimeout(() => setSnapFlashGroup(null), 350);
        }

        // Neu toan bo cac manh da lien ket thanh 1 khoi duy nhat, can ngay vao giua khung
        const uniqueGroups = new Set(Object.values(next).map((x) => x.groupId));
        if (Object.keys(next).length === totalPieces && uniqueGroups.size === 1) {
          for (const id of Object.keys(next).map(Number)) {
            const p = pieces[id];
            next[id] = { x: p.c * CELL, y: p.r * CELL, groupId: targetGroupId };
          }
        }

        return next;
      });

      setZOrder((prev) => [...prev.filter((x) => !pieceIds.includes(x)), ...pieceIds]);
    },
    [cols, rows, pieces, totalPieces],
  );

  // Pointer listeners cho keo tha muot ma
  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      const moved = dragState.moved || dist > 4;
      setDragState((prev) => (prev ? { ...prev, clientX: e.clientX, clientY: e.clientY, moved } : null));
    };

    const onUp = (e: PointerEvent) => {
      if (dragState.moved) {
        const pt = clientToBoard(
          e.clientX - dragState.grabOffsetX,
          e.clientY - dragState.grabOffsetY,
        );
        if (pt) {
          // Chuyen tam o vuong core thanh goc tren-trai
          dropClusterOnBoard(
            dragState.pieceIds,
            dragState.anchorId,
            pt.x - CELL / 2,
            pt.y - CELL / 2,
          );
        }
      } else if (dragState.source === 'tray') {
        // Click nhanh vao 1 manh trong khay -> dat vao giua khung de keo tiep
        const rng = createRng(Date.now() ^ dragState.anchorId);
        const rx = rng.int(Math.floor(CELL * 0.5), Math.max(CELL, (cols - 1) * CELL));
        const ry = rng.int(Math.floor(CELL * 0.5), Math.max(CELL, (rows - 1) * CELL));
        dropClusterOnBoard([dragState.anchorId], dragState.anchorId, rx, ry);
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragState, clientToBoard, dropClusterOnBoard, cols, rows]);

  const unplacedIds = useMemo(
    () =>
      trayOrder.filter((id) => {
        if (boardPieces[id]) return false;
        if (trayFilter === 'edge') return pieces[id]?.isEdge;
        return true;
      }),
    [trayOrder, boardPieces, trayFilter, pieces],
  );

  // Thu hoi cac manh le chua ghep nhom ve lai khay
  function returnLooseToTray() {
    if (disabled) return;
    setBoardPieces((prev) => {
      const next: Record<number, PlacedPiece> = {};
      for (const [idStr, st] of Object.entries(prev)) {
        if ((groupSizes.get(st.groupId) ?? 0) >= 2) {
          next[Number(idStr)] = st;
        }
      }
      return next;
    });
  }

  const orderedBoardIds = useMemo(() => {
    const keys = Object.keys(boardPieces).map(Number);
    const zMap = new Map(zOrder.map((id, idx) => [id, idx]));
    return keys.sort((a, b) => (zMap.get(a) ?? 0) - (zMap.get(b) ?? 0));
  }, [boardPieces, zOrder]);

  const draggingSet = useMemo(() => new Set(dragState?.moved ? dragState.pieceIds : []), [dragState]);
  const pct = Math.round((currentScore / totalPieces) * 100);

  return (
    <div className="flex flex-col gap-4 p-3 sm:p-5 select-none">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-semibold text-slate-200">
            Tiến độ ghép:{' '}
            <strong className="font-mono text-emerald-300">
              {pct}% ({currentScore}/{totalPieces})
            </strong>
          </span>
          <span className="text-slate-400 hidden md:inline">
            Kéo mảnh vào khung, ghép các mảnh khớp gần nhau để tự liên kết thành cụm
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onClick={returnLooseToTray}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
            title="Thu các mảnh chưa liên kết về khay"
          >
            <Undo2 className="w-3.5 h-3.5" /> Gom mảnh lẻ
          </button>
          <button
            type="button"
            onClick={() => setShowGhost((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer transition ${
              showGhost
                ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-200'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <Grid className="w-3.5 h-3.5" /> Nền mờ
          </button>
          <button
            type="button"
            onPointerDown={() => setShowRefModal(true)}
            onPointerUp={() => setShowRefModal(false)}
            onPointerLeave={() => setShowRefModal(false)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-cyan-400" /> Giữ xem mẫu
          </button>
        </div>
      </div>

      {/* Main Workspace: Freeform Puzzle Frame + Pieces Tray */}
      <div className="grid xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 flex justify-center">
          {/* Chi hien thi KHUNG ngoai, khong ve san luoi hay o vi tri ben trong */}
          <div
            ref={frameRef}
            className="relative w-full max-w-[540px] rounded-xl border-2 border-dashed border-slate-600/80 bg-[#050811] shadow-2xl"
            style={{ aspectRatio: `${cols} / ${rows}` }}
          >
            {showGhost && (
              <img
                src={imageUrl}
                alt="Gợi ý nền"
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none rounded-xl"
              />
            )}

            {showRefModal && (
              <div className="absolute inset-0 z-40 rounded-xl overflow-hidden">
                <img src={imageUrl} alt="Ảnh gốc" className="w-full h-full object-cover" />
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 text-xs font-bold text-cyan-300">
                  Ảnh gốc tham khảo
                </div>
              </div>
            )}

            {orderedBoardIds.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  Kéo thả (hoặc bấm) các mảnh từ khay vào trong khung này để ghép
                </p>
              </div>
            )}

            {/* Cac manh dang nam tren ban choi */}
            {orderedBoardIds.map((id) => {
              const p = pieces[id];
              const st = boardPieces[id];
              if (!p || !st || draggingSet.has(id)) return null;
              const isLinked = (groupSizes.get(st.groupId) ?? 0) >= 2;
              const isFlashing = snapFlashGroup === st.groupId;

              const leftPct = ((st.x - TAB) / (cols * CELL)) * 100;
              const topPct = ((st.y - TAB) / (rows * CELL)) * 100;
              const widthPct = (BOX / (cols * CELL)) * 100;
              const heightPct = (BOX / (rows * CELL)) * 100;

              return (
                <div
                  key={id}
                  onPointerDown={(e) => {
                    if (disabled) return;
                    e.preventDefault();
                    e.stopPropagation();
                    const cellPx = getCellPx();
                    const rect = frameRef.current!.getBoundingClientRect();
                    const pieceCenterX = rect.left + ((st.x + CELL / 2) / (cols * CELL)) * rect.width;
                    const pieceCenterY = rect.top + ((st.y + CELL / 2) / (rows * CELL)) * rect.height;

                    const groupPieceIds = Object.entries(boardPieces)
                      .filter(([, v]) => v.groupId === st.groupId)
                      .map(([k]) => Number(k));

                    setDragState({
                      source: 'board',
                      pieceIds: groupPieceIds,
                      anchorId: id,
                      clientX: e.clientX,
                      clientY: e.clientY,
                      startX: e.clientX,
                      startY: e.clientY,
                      grabOffsetX: e.clientX - pieceCenterX,
                      grabOffsetY: e.clientY - pieceCenterY,
                      cellPx,
                      moved: false,
                    });
                  }}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${widthPct}%`,
                    height: `${heightPct}%`,
                  }}
                  className={`absolute touch-none cursor-grab active:cursor-grabbing ${
                    isFlashing ? 'drop-shadow-[0_0_12px_rgba(52,211,153,0.9)]' : ''
                  }`}
                >
                  <PieceSvg
                    piece={p}
                    rows={rows}
                    cols={cols}
                    imageUrl={imageUrl}
                    uid={uid}
                    scope="board"
                    linked={isLinked}
                    className="w-full h-full"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Pieces Tray */}
        <div className="xl:col-span-4 rounded-2xl bg-slate-900/75 border border-slate-800 p-3 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setTrayFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
                  trayFilter === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3 h-3" /> Khay ({totalPieces - Object.keys(boardPieces).length})
              </button>
              <button
                type="button"
                onClick={() => setTrayFilter('edge')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  trayFilter === 'edge' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Mảnh viền
              </button>
            </div>

            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                const rng = createRng(Date.now() ^ effectiveSeed);
                setTrayOrder((prev) => rng.shuffle(prev));
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3 h-3" /> Xáo khay
            </button>
          </div>

          {unplacedIds.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              {isCompleted ? 'Đã ghép hoàn chỉnh bức tranh!' : 'Tất cả mảnh đang nằm trên bàn chơi.'}
            </div>
          ) : (
            <div className="grid grid-rows-2 grid-flow-col auto-cols-[66px] xl:grid-rows-none xl:grid-flow-row xl:grid-cols-3 gap-2 overflow-x-auto xl:overflow-x-visible xl:max-h-[420px] xl:overflow-y-auto p-1 touch-pan-x xl:touch-auto">
              {unplacedIds.map((id) => {
                const p = pieces[id];
                const isDraggingThis = draggingSet.has(id);
                return (
                  <div
                    key={id}
                    onPointerDown={(e) => {
                      if (disabled) return;
                      e.preventDefault();
                      setDragState({
                        source: 'tray',
                        pieceIds: [id],
                        anchorId: id,
                        clientX: e.clientX,
                        clientY: e.clientY,
                        startX: e.clientX,
                        startY: e.clientY,
                        grabOffsetX: 0,
                        grabOffsetY: 0,
                        cellPx: getCellPx(),
                        moved: false,
                      });
                    }}
                    className={`aspect-square p-1.5 rounded-xl border bg-slate-950/75 hover:bg-slate-800/80 border-slate-800 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing transition ${
                      isDraggingThis ? 'opacity-25' : ''
                    }`}
                  >
                    <PieceSvg
                      piece={p}
                      rows={rows}
                      cols={cols}
                      imageUrl={imageUrl}
                      uid={uid}
                      scope="tray"
                      className="w-full h-full drop-shadow-md"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Floating Dragged Cluster via Portal */}
      {dragState?.moved &&
        createPortal(
          <div className="fixed inset-0 z-[9999] pointer-events-none">
            {dragState.pieceIds.map((id) => {
              const p = pieces[id];
              const anchorSt = boardPieces[dragState.anchorId];
              const st = boardPieces[id];
              const dxCells = anchorSt && st ? (st.x - anchorSt.x) / CELL : 0;
              const dyCells = anchorSt && st ? (st.y - anchorSt.y) / CELL : 0;
              const boxPx = (BOX / CELL) * dragState.cellPx;
              const centerX = dragState.clientX - dragState.grabOffsetX + dxCells * dragState.cellPx;
              const centerY = dragState.clientY - dragState.grabOffsetY + dyCells * dragState.cellPx;

              return (
                <div
                  key={id}
                  style={{
                    position: 'fixed',
                    left: centerX,
                    top: centerY,
                    width: boxPx,
                    height: boxPx,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  <PieceSvg
                    piece={p}
                    rows={rows}
                    cols={cols}
                    imageUrl={imageUrl}
                    uid={uid}
                    scope="drag"
                    highlight
                    className="w-full h-full drop-shadow-[0_12px_20px_rgba(0,0,0,0.75)]"
                  />
                </div>
              );
            })}
          </div>,
          document.body,
        )}

      {isCompleted && (
        <div className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-sm font-bold animate-pop mx-auto">
          <Sparkles className="w-4 h-4" /> Hoàn thành bức tranh Jigsaw!
        </div>
      )}
    </div>
  );
}

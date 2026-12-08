import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { PieceSvg } from './PieceSvg';
import type { PieceDef } from './types';

interface JigsawTrayProps {
  trayRef: RefObject<HTMLDivElement | null>;
  pieces: PieceDef[];
  unplacedIds: number[];
  rows: number;
  cols: number;
  imageUrl: string;
  uid: string;
  isCompleted: boolean;
  isOverTray: boolean;
  draggingSet: Set<number>;
  onTrayPiecePointerDown: (e: ReactPointerEvent<HTMLDivElement>, id: number) => void;
}

/** Khay chứa toàn bộ mảnh ghép nằm gọn phía dưới khung, hỗ trợ kéo mảnh từ khung bỏ lại vào khay. */
export function JigsawTray({
  trayRef,
  pieces,
  unplacedIds,
  rows,
  cols,
  imageUrl,
  uid,
  isCompleted,
  isOverTray,
  draggingSet,
  onTrayPiecePointerDown,
}: JigsawTrayProps) {
  return (
    <div
      ref={trayRef}
      data-testid="jigsaw-tray"
      className={`w-full rounded-2xl border p-2.5 sm:p-3 transition-colors duration-150 ${
        isOverTray
          ? 'bg-cyan-950/35 border-cyan-400/80 ring-2 ring-cyan-400/45 shadow-[0_0_24px_rgba(34,211,238,0.2)]'
          : 'bg-slate-900/75 border-slate-800'
      }`}
    >
      {unplacedIds.length === 0 ? (
        <div className="min-h-[72px] flex items-center justify-center text-center text-xs text-slate-400">
          {isOverTray
            ? 'Thả ra để bỏ mảnh lại vào khay'
            : isCompleted
              ? 'Đã ghép hoàn chỉnh bức tranh!'
              : 'Kéo mảnh thả vào đây để cất lại vào khay'}
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
          {unplacedIds.map((id) => {
            const p = pieces[id];
            const isDraggingThis = draggingSet.has(id);
            return (
              <div
                key={id}
                onPointerDown={(e) => onTrayPiecePointerDown(e, id)}
                className={`aspect-square p-1.5 rounded-xl border bg-slate-950/75 hover:bg-slate-800/80 hover:border-cyan-400/50 border-slate-800 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing transition ${
                  isDraggingThis ? 'opacity-25 scale-95' : 'hover:-translate-y-0.5'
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
  );
}

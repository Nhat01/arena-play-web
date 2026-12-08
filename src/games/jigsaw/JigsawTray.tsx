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
  onTrayPiecePointerDown: (
    e: ReactPointerEvent<HTMLDivElement>,
    id: number,
    fromVerticalDrawer?: boolean,
  ) => void;
}

/**
 * Khay chứa mảnh ghép (Phương án B):
 * - Mobile: khung cao cố định, cuộn dọc bên trong khay (6 cột) để cả khung ghép và khay
 *   nằm trọn trong 1 màn hình không cuộn trang; hỗ trợ chạm nhanh đưa lên bảng hoặc kéo thả.
 * - Desktop: lưới tự xuống dòng rộng rãi.
 */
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
      className={`w-full max-w-full min-w-0 rounded-2xl border p-2 sm:p-3 space-y-1.5 sm:space-y-2 transition-colors duration-150 ${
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
        <>
          <div
            data-testid="jigsaw-tray-drawer"
            className="grid grid-cols-6 sm:grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-1.5 sm:gap-2 max-h-[172px] sm:max-h-none overflow-y-auto sm:overflow-y-visible pr-1 sm:pr-0 overscroll-y-contain"
          >
            {unplacedIds.map((id) => {
              const p = pieces[id];
              const isDraggingThis = draggingSet.has(id);
              return (
                <div
                  key={id}
                  data-testid={`jigsaw-tray-piece-${id}`}
                  onPointerDown={(e) => {
                    const isMobileDrawer =
                      typeof window !== 'undefined' ? window.innerWidth < 640 : true;
                    onTrayPiecePointerDown(e, id, isMobileDrawer);
                  }}
                  className={`aspect-square p-1 sm:p-1.5 rounded-xl border bg-slate-950/75 hover:bg-slate-800/80 hover:border-cyan-400/50 border-slate-800 flex items-center justify-center touch-pan-y sm:touch-none cursor-grab active:cursor-grabbing transition select-none ${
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

          <p className="text-[11px] text-slate-400 text-center leading-tight sm:hidden">
            Chạm để đưa lên bảng hoặc kéo thả trực tiếp ({unplacedIds.length} mảnh)
          </p>
        </>
      )}
    </div>
  );
}

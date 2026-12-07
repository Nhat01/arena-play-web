import type { PointerEvent as ReactPointerEvent } from 'react';
import { Layers, RotateCcw } from 'lucide-react';
import { PieceSvg } from './PieceSvg';
import type { PieceDef } from './types';

interface JigsawTrayProps {
  pieces: PieceDef[];
  unplacedIds: number[];
  rows: number;
  cols: number;
  imageUrl: string;
  uid: string;
  totalPieces: number;
  boardCount: number;
  isCompleted: boolean;
  disabled: boolean;
  trayFilter: 'all' | 'edge';
  draggingSet: Set<number>;
  onFilterChange: (filter: 'all' | 'edge') => void;
  onShuffle: () => void;
  onTrayPiecePointerDown: (e: ReactPointerEvent<HTMLDivElement>, id: number) => void;
}

/** Khay chứa các mảnh chưa đặt lên bàn. */
export function JigsawTray({
  pieces,
  unplacedIds,
  rows,
  cols,
  imageUrl,
  uid,
  totalPieces,
  boardCount,
  isCompleted,
  disabled,
  trayFilter,
  draggingSet,
  onFilterChange,
  onShuffle,
  onTrayPiecePointerDown,
}: JigsawTrayProps) {
  return (
    <div className="xl:col-span-4 rounded-2xl bg-slate-900/75 border border-slate-800 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800 text-[11px]">
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
              trayFilter === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3 h-3" /> Khay ({totalPieces - boardCount})
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('edge')}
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
          onClick={onShuffle}
          title="Xáo khay (phím R)"
          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <RotateCcw className="w-3 h-3" /> Xáo khay
          <kbd className="rounded border border-white/15 bg-slate-950/70 px-1 py-0.5 text-[10px] font-mono leading-none text-slate-400">
            R
          </kbd>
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
                onPointerDown={(e) => onTrayPiecePointerDown(e, id)}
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
  );
}

import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { getTripleTileDockState } from '../tier1Logic';
import { SYMBOLS } from './symbols';
import { TileArt } from './TileArt';
import type { DockTile } from './types';

interface TripleTileDockProps {
  dock: DockTile[];
  dockCapacity: number;
  flashKind: number | null;
  hiddenIds: Set<number>;
  registerSlotRef: (idx: number, el: HTMLDivElement | null) => void;
}

/** Khay chờ 7 ô với chuyển động trượt dồn chỗ mượt mà và cảnh báo đầy khay. */
export function TripleTileDock({
  dock,
  dockCapacity,
  flashKind,
  hiddenIds,
  registerSlotRef,
}: TripleTileDockProps) {
  const flashSym = flashKind != null ? SYMBOLS[flashKind] : null;
  const dockState = getTripleTileDockState(dock.length, dockCapacity);

  return (
    <div
      className={`relative w-full max-w-[440px] rounded-2xl p-2 bg-gradient-to-b from-amber-950/85 to-stone-950 border-2 shadow-xl transition-colors ${
        flashSym
          ? 'border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.45)]'
          : dockState === 'critical'
            ? 'border-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.45)] animate-urgent'
            : dockState === 'warn'
              ? 'border-amber-500/80'
              : 'border-amber-700/70'
      }`}
    >
      <AnimatePresence>
        {flashSym && (
          <motion.div
            key={`burst-${flashKind}-${dock.length}`}
            initial={{ opacity: 0, y: 8, scale: 0.85 }}
            animate={{ opacity: 1, y: -12, scale: 1.04 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.35 }}
            className="absolute -top-6 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 shadow-lg pointer-events-none z-30 whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" /> +1 bộ {flashSym.label}!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nền 7 khe khay chờ cố định đồng nhất kích thước với lớp thẻ trượt */}
      <div className="relative">
        <div className="grid grid-cols-7">
          {Array.from({ length: dockCapacity }, (_, idx) => (
            <div key={idx} className="p-[2px] sm:p-[3px]">
              <div
                ref={(el) => registerSlotRef(idx, el)}
                className="aspect-square rounded-xl bg-black/45 border border-amber-800/45 shadow-inner"
              />
            </div>
          ))}
        </div>

        {/* Lớp các thẻ trên khay trượt mượt theo vị trí index */}
        <div className="absolute inset-0 pointer-events-none">
          <AnimatePresence initial={false}>
            {dock.map((item, idx) => {
              const sym = SYMBOLS[item.kind] ?? SYMBOLS[0];
              const isHiddenWhileFlying = hiddenIds.has(item.id);

              return (
                <motion.div
                  key={item.id}
                  initial={false}
                  animate={{
                    x: `${idx * 100}%`,
                    scale: isHiddenWhileFlying ? 0.85 : 1,
                    opacity: isHiddenWhileFlying ? 0 : 1,
                  }}
                  exit={{
                    scale: 1.28,
                    opacity: 0,
                    transition: { duration: 0.18, ease: 'easeOut' },
                  }}
                  transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: `${100 / dockCapacity}%`,
                    height: '100%',
                  }}
                  className="p-[2px] sm:p-[3px]"
                >
                  <div className="w-full h-full rounded-xl bg-gradient-to-b from-[#fffef9] to-[#ece3d2] border border-amber-200 shadow-[0_3px_0_#c5bba9,0_4px_8px_rgba(0,0,0,0.4)] flex items-center justify-center">
                    <div
                      className="w-[82%] h-[82%] rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: sym.tint }}
                    >
                      <TileArt kind={item.kind} className="w-[78%] h-[78%]" />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

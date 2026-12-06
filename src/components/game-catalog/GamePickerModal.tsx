import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Gamepad2, Sparkles, X } from 'lucide-react';
import { GamePickerCard } from './GamePickerCard';
import { GamePickerFilters } from './GamePickerFilters';
import { getGameMeta } from './meta';
import { stripAccents } from './search';
import type { GameCategoryId, PickerModalProps } from './types';

/** Hộp thoại chọn game cho một vòng đấu. */
export function GamePickerModal({
  open,
  games,
  currentGameId,
  roundNumber,
  onSelect,
  onClose,
}: PickerModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GameCategoryId>('all');

  const counts = useMemo(() => {
    const map: Record<GameCategoryId, number> = {
      all: games.length,
      logic: 0,
      match: 0,
      arcade: 0,
      speed: 0,
    };
    for (const g of games) {
      const cat = getGameMeta(g.id).category;
      map[cat]++;
    }
    return map;
  }, [games]);

  const filtered = useMemo(() => {
    const q = stripAccents(query.trim());
    return games.filter((g) => {
      const meta = getGameMeta(g.id);
      if (category !== 'all' && meta.category !== category) return false;
      if (!q) return true;
      const haystack = stripAccents(
        `${g.label} ${g.id} ${meta.shortDesc} ${(meta.tags ?? []).join(' ')}`,
      );
      return haystack.includes(q);
    });
  }, [games, query, category]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  // Render qua portal để luôn căn giữa viewport, không bị lệch khi component cha
  // có transform/animation (animate-pop tạo containing block cho position: fixed).
  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-3xl bg-[#0b1120] border border-slate-700/80 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                Chọn trò chơi cho Vòng {roundNumber}
              </h3>
              <p className="text-[11px] text-slate-400">
                Tìm nhanh theo tên, từ khóa hoặc lọc theo thể loại ({games.length} trò chơi)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <GamePickerFilters
          query={query}
          onQueryChange={setQuery}
          category={category}
          onCategoryChange={setCategory}
          counts={counts}
        />

        {/* Game Cards Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              Không tìm thấy trò chơi nào khớp với "{query}".
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((g) => (
                <GamePickerCard
                  key={g.id}
                  game={g}
                  selected={g.id === currentGameId}
                  onPick={() => {
                    onSelect(g.id);
                    onClose();
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer tip */}
        <div className="px-4 sm:px-6 py-2.5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Sau khi chọn game, bạn có thể chọn nhanh 5 mức độ khó có sẵn.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

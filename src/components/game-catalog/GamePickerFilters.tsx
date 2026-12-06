import { Search, X } from 'lucide-react';
import { GAME_CATEGORIES } from './meta';
import type { GameCategoryId } from './types';

interface GamePickerFiltersProps {
  query: string;
  onQueryChange: (value: string) => void;
  category: GameCategoryId;
  onCategoryChange: (id: GameCategoryId) => void;
  counts: Record<GameCategoryId, number>;
}

/** Ô tìm kiếm và các nút lọc thể loại của bảng chọn game. */
export function GamePickerFilters({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  counts,
}: GamePickerFiltersProps) {
  return (
    <div className="px-4 sm:px-6 py-3 space-y-3 border-b border-slate-800/80 bg-slate-900/40">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Tìm game (vd: nối điểm, bắn bóng, tháo ốc, spot, xếp gạch, pikachu...)"
          className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs sm:text-sm text-white"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {GAME_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onCategoryChange(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
              <span className="font-mono text-[10px] opacity-75">({counts[cat.id]})</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

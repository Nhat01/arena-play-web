import { Check, Clock } from 'lucide-react';
import type { GameCatalogItem } from '../../types/game';
import { getGameMeta } from './meta';

interface GamePickerCardProps {
  game: GameCatalogItem;
  selected: boolean;
  onPick: () => void;
}

/** Một thẻ game trong lưới chọn game. */
export function GamePickerCard({ game, selected, onPick }: GamePickerCardProps) {
  const meta = getGameMeta(game.id);
  const dur = typeof game.defaults?.durationSec === 'number' ? game.defaults.durationSec : 180;

  return (
    <button
      type="button"
      onClick={onPick}
      className={`text-left rounded-2xl p-3.5 border transition cursor-pointer flex flex-col justify-between gap-2.5 group ${
        selected
          ? 'bg-indigo-500/15 border-indigo-400 ring-1 ring-indigo-400/40'
          : 'bg-slate-900/75 hover:bg-slate-800/80 border-slate-800 hover:border-slate-600'
      }`}
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-700/80 flex items-center justify-center text-xl shrink-0 shadow-inner group-hover:scale-105 transition-transform">
              {meta.icon}
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm text-white truncate">{game.label}</div>
              <div className="font-mono text-[10px] text-slate-400">{game.id}</div>
            </div>
          </div>
          {selected && (
            <span className="shrink-0 w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center">
              <Check className="w-3 h-3" />
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-2">{meta.shortDesc}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-800/70">
        <div className="flex flex-wrap gap-1">
          {(meta.tags ?? []).slice(0, 2).map((t) => (
            <span
              key={t}
              className="px-1.5 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[10px] text-cyan-300 font-semibold"
            >
              {t}
            </span>
          ))}
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
          <Clock className="w-3 h-3" /> {dur}s
        </span>
      </div>
    </button>
  );
}

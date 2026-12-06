import { ArrowDown, ArrowUp, ChevronRight, Copy, Gauge, Trash2 } from 'lucide-react';
import type { GameCatalogItem } from '../../types/game';
import { getGameMeta } from '../GameCatalogPicker';
import { DIFFICULTY_LEVELS } from './constants';
import { getGameConfigSummary } from './draft';
import type { DifficultyKey, DraftRound } from './types';
import { formatDurationLabel } from './ui';

interface RoundCardHeaderProps {
  draft: DraftRound;
  roundNumber: number;
  disabled: boolean;
  games: GameCatalogItem[];
  isCollapsed: boolean;
  activeDifficulty: DifficultyKey | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canRemove: boolean;
  onToggleCollapse: () => void;
  onApplyDifficulty: (level: DifficultyKey) => void;
  onDuplicate: () => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}

/** Dòng tiêu đề của thẻ vòng: tên vòng, độ khó và các nút thao tác nhanh. */
export function RoundCardHeader({
  draft: d,
  roundNumber,
  disabled,
  games,
  isCollapsed,
  activeDifficulty,
  canMoveUp,
  canMoveDown,
  canRemove,
  onToggleCollapse,
  onApplyDifficulty,
  onDuplicate,
  onMove,
  onRemove,
}: RoundCardHeaderProps) {
  const configSummary = getGameConfigSummary(d);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Mở rộng cấu hình vòng' : 'Thu gọn vòng'}
          className="inline-flex items-center gap-1 font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 cursor-pointer transition"
        >
          <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isCollapsed ? '' : 'rotate-90'}`} />
          Vòng {roundNumber}
        </button>

        {isCollapsed ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 truncate max-w-full">
            <span>{getGameMeta(d.game).icon}</span>
            <span className="font-semibold">{games.find((g) => g.id === d.game)?.label ?? d.game}</span>
            <span className="text-slate-500">•</span>
            <span className="text-cyan-300 font-mono text-[11px]">{formatDurationLabel(d.durationSec)}</span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400 text-[11px] truncate">{configSummary}</span>
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-1 text-[11px]">
            <span className="text-slate-500 flex items-center gap-1 mr-1">
              <Gauge className="w-3 h-3" /> Độ khó:
            </span>
            {DIFFICULTY_LEVELS.map((lv) => {
              const isSel = activeDifficulty === lv.key;
              return (
                <button
                  key={lv.key}
                  type="button"
                  disabled={disabled}
                  aria-pressed={isSel}
                  onClick={() => onApplyDifficulty(lv.key)}
                  className={`px-2.5 py-0.5 rounded-md border font-semibold transition cursor-pointer disabled:opacity-40 ${
                    isSel
                      ? lv.activeCls
                      : `bg-slate-950 border-slate-800 text-slate-300 ${lv.idleCls}`
                  }`}
                >
                  {lv.label}
                </button>
              );
            })}
            {!activeDifficulty && (
              <span className="ml-1 px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-400 text-[10px]">
                Tùy chỉnh
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          disabled={disabled}
          onClick={onDuplicate}
          title="Nhân bản vòng này"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={disabled || !canMoveUp}
          onClick={() => onMove(-1)}
          title="Đưa lên trước"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={disabled || !canMoveDown}
          onClick={() => onMove(1)}
          title="Đưa xuống sau"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={disabled || !canRemove}
          onClick={onRemove}
          title="Xóa vòng"
          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 disabled:opacity-30 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

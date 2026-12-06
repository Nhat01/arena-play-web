import { ChevronDown, RotateCcw, Sliders } from 'lucide-react';
import type { GameCatalogItem } from '../../types/game';
import { getGameMeta } from '../GameCatalogPicker';
import { detectDifficulty } from './difficulty';
import { getGameConfigSummary, supportsCompletion } from './draft';
import { GameConfigSections } from './GameConfigSections';
import { RoundCardHeader } from './RoundCardHeader';
import { RoundRulesPanel } from './RoundRulesPanel';
import type { DifficultyKey, DraftRound } from './types';

interface RoundCardProps {
  draft: DraftRound;
  roundNumber: number;
  disabled: boolean;
  games: GameCatalogItem[];
  isCollapsed: boolean;
  rulesExpanded: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canRemove: boolean;
  onToggleCollapse: () => void;
  onToggleRules: () => void;
  onChangeGame: () => void;
  onApplyDifficulty: (level: DifficultyKey) => void;
  onDuplicate: () => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onResetOptions: () => void;
  onUpdateDraft: (patch: Partial<DraftRound>) => void;
  onUpdateOption: (key: string, value: unknown) => void;
}

export function RoundCard({
  draft: d,
  roundNumber,
  disabled,
  games,
  isCollapsed,
  rulesExpanded,
  canMoveUp,
  canMoveDown,
  canRemove,
  onToggleCollapse,
  onToggleRules,
  onChangeGame,
  onApplyDifficulty,
  onDuplicate,
  onMove,
  onRemove,
  onResetOptions,
  onUpdateDraft,
  onUpdateOption,
}: RoundCardProps) {
  const canComplete = supportsCompletion(d);
  const configSummary = getGameConfigSummary(d);

  return (
    <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3 transition">
      <RoundCardHeader
        draft={d}
        roundNumber={roundNumber}
        disabled={disabled}
        games={games}
        isCollapsed={isCollapsed}
        activeDifficulty={detectDifficulty(d)}
        canMoveUp={canMoveUp}
        canMoveDown={canMoveDown}
        canRemove={canRemove}
        onToggleCollapse={onToggleCollapse}
        onApplyDifficulty={onApplyDifficulty}
        onDuplicate={onDuplicate}
        onMove={onMove}
        onRemove={onRemove}
      />

      {!isCollapsed && (
        <>
          <div className="text-xs">
            <label className="text-slate-400 block mb-1">Trò chơi</label>
            <button
              type="button"
              disabled={disabled}
              onClick={onChangeGame}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-cyan-400/70 hover:bg-slate-900 transition text-left cursor-pointer disabled:opacity-50 group"
            >
              <span className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-lg shrink-0">
                {getGameMeta(d.game).icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-white truncate">
                    {games.find((g) => g.id === d.game)?.label ?? d.game}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 shrink-0">{d.game}</span>
                </span>
                <span className="block text-[11px] text-slate-400 truncate">
                  {getGameMeta(d.game).shortDesc}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 group-hover:bg-slate-700 text-[10px] font-bold text-slate-300 shrink-0">
                Đổi game <ChevronDown className="w-3 h-3" />
              </span>
            </button>
          </div>

          <RoundRulesPanel
            draft={d}
            disabled={disabled}
            rulesExpanded={rulesExpanded}
            canComplete={canComplete}
            onToggleRules={onToggleRules}
            onUpdateDraft={onUpdateDraft}
          />

          <div className="rounded-xl bg-slate-950/55 border border-slate-800/90 p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
              <div className="flex items-center gap-2 min-w-0">
                <Sliders className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="text-xs font-bold text-slate-200">Cấu hình trò chơi</span>
                <span className="text-[11px] text-cyan-300/90 font-mono truncate">{configSummary}</span>
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={onResetOptions}
                title="Khôi phục tùy chọn mặc định của trò chơi này"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-[10px] font-semibold text-slate-300 cursor-pointer disabled:opacity-40 transition"
              >
                <RotateCcw className="w-3 h-3" /> Mặc định
              </button>
            </div>

            <GameConfigSections
              draft={d}
              disabled={disabled}
              updateDraft={onUpdateDraft}
              updateOption={onUpdateOption}
            />
          </div>
        </>
      )}
    </div>
  );
}

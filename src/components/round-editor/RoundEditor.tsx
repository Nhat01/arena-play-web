import { useEffect, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import type { AdminRoundConfig, GameCatalogItem } from '../../types/game';
import { GamePickerModal } from '../GameCatalogPicker';
import {
  DEFAULT_PARAMS_JSON,
  defaultOptionsFor,
  draftToRound,
  gameCanComplete,
  resetDraftOptions,
  toDraft,
} from './draft';
import { presetFor } from './difficulty';
import { RoundCard } from './RoundCard';
import type { DifficultyKey, DraftRound } from './types';
import { formatDurationLabel } from './ui';

interface Props {
  games: GameCatalogItem[];
  rounds: AdminRoundConfig[];
  roundIndex: number;
  disabled: boolean;
  onSave: (upcomingRounds: AdminRoundConfig[]) => Promise<void>;
}

export function RoundEditor({ games, rounds, roundIndex, disabled, onSave }: Props) {
  const [drafts, setDrafts] = useState<DraftRound[]>([]);
  const [saving, setSaving] = useState(false);
  const [pickerIdx, setPickerIdx] = useState<number | null>(null);
  const [expandedRules, setExpandedRules] = useState<Record<number, boolean>>({});
  const [collapsedRounds, setCollapsedRounds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const upcoming = rounds.slice(roundIndex + 1);
    setDrafts(upcoming.map(toDraft));
  }, [rounds, roundIndex]);

  function updateDraft(idx: number, patch: Partial<DraftRound>) {
    setDrafts((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  }

  function updateOption(idx: number, key: string, value: unknown) {
    setDrafts((prev) =>
      prev.map((d, i) => (i === idx ? { ...d, options: { ...d.options, [key]: value } } : d)),
    );
  }

  function resetGameOptions(idx: number) {
    const d = drafts[idx];
    if (!d) return;
    updateDraft(idx, resetDraftOptions(d.game));
  }

  function duplicateRound(idx: number) {
    setDrafts((prev) => {
      const target = prev[idx];
      if (!target) return prev;
      const clone: DraftRound = {
        ...target,
        options: { ...target.options },
      };
      const next = prev.slice();
      next.splice(idx + 1, 0, clone);
      return next;
    });
  }

  function applyDifficulty(idx: number, level: DifficultyKey) {
    const d = drafts[idx];
    if (!d) return;
    const p = presetFor(d.game, level, d.options);
    updateDraft(idx, {
      durationSec: p.durationSec,
      options: p.options,
      ...(p.paramsJson ? { paramsJson: p.paramsJson } : {}),
    });
  }

  function changeGame(idx: number, gameId: string) {
    if (idx < 0 || idx >= drafts.length) return;
    const cat = games.find((g) => g.id === gameId);
    const dur = typeof cat?.defaults?.durationSec === 'number' ? cat.defaults.durationSec : 180;
    updateDraft(idx, {
      game: gameId,
      durationSec: dur,
      passMode: gameCanComplete(gameId) ? drafts[idx].passMode : 'rank',
      options: defaultOptionsFor(gameId),
      paramsJson: DEFAULT_PARAMS_JSON,
    });
  }

  function addRound() {
    const g = games[0]?.id || 'jigsaw';
    const dur = (games[0]?.defaults?.durationSec as number) || 180;
    setDrafts((prev) => [
      ...prev,
      {
        game: g,
        durationSec: dur,
        quotaType: 'none',
        quotaValue: 50,
        passMode: 'rank',
        endWhenFull: true,
        pointsMode: 'rank',
        options: defaultOptionsFor(g),
        paramsJson: DEFAULT_PARAMS_JSON,
      },
    ]);
  }

  function moveRound(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= drafts.length) return;
    setDrafts((prev) => {
      const next = prev.slice();
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }

  function removeRound(idx: number) {
    setPickerIdx(null);
    setDrafts((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSave() {
    if (!drafts.length) return;
    setSaving(true);
    await onSave(drafts.map(draftToRound));
    setSaving(false);
  }

  const playedRounds = rounds.slice(0, roundIndex + 1);

  return (
    <div className="space-y-4">
      {playedRounds.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Các vòng đã/đang diễn ra</div>
          <div className="flex flex-wrap gap-2">
            {playedRounds.map((r, i) => (
              <span
                key={i}
                className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400 font-mono"
              >
                Vòng {i + 1}: {r.label || r.game} ({r.durationSec}s)
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {drafts.map((d, idx) => (
          <RoundCard
            key={idx}
            draft={d}
            roundNumber={roundIndex + 2 + idx}
            disabled={disabled}
            games={games}
            isCollapsed={!!collapsedRounds[idx]}
            rulesExpanded={!!expandedRules[idx]}
            canMoveUp={idx !== 0}
            canMoveDown={idx !== drafts.length - 1}
            canRemove={drafts.length > 1}
            onToggleCollapse={() => setCollapsedRounds((prev) => ({ ...prev, [idx]: !prev[idx] }))}
            onToggleRules={() => setExpandedRules((prev) => ({ ...prev, [idx]: !prev[idx] }))}
            onChangeGame={() => setPickerIdx(idx)}
            onApplyDifficulty={(level) => applyDifficulty(idx, level)}
            onDuplicate={() => duplicateRound(idx)}
            onMove={(dir) => moveRound(idx, dir)}
            onRemove={() => removeRound(idx)}
            onResetOptions={() => resetGameOptions(idx)}
            onUpdateDraft={(patch) => updateDraft(idx, patch)}
            onUpdateOption={(key, value) => updateOption(idx, key, value)}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={disabled}
            onClick={addRound}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-4 h-4" /> Thêm vòng mới
          </button>
          {drafts.length > 0 && (
            <span className="text-[11px] text-slate-400 font-mono">
              {drafts.length} vòng sắp tới • Tổng ~{formatDurationLabel(drafts.reduce((s, r) => s + (Number(r.durationSec) || 0), 0))}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={disabled || saving || drafts.length === 0}
          onClick={handleSave}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-40 shadow-lg shadow-indigo-950/50"
        >
          <Save className="w-4 h-4" /> {saving ? 'Đang lưu...' : 'Lưu cấu hình các vòng'}
        </button>
      </div>

      <GamePickerModal
        open={pickerIdx !== null}
        games={games}
        currentGameId={pickerIdx !== null ? drafts[pickerIdx]?.game ?? '' : ''}
        roundNumber={pickerIdx !== null ? roundIndex + 2 + pickerIdx : 1}
        onSelect={(gameId) => {
          if (pickerIdx !== null) changeGame(pickerIdx, gameId);
        }}
        onClose={() => setPickerIdx(null)}
      />
    </div>
  );
}

import { ChevronRight, Clock, Settings2 } from 'lucide-react';
import type { PassMode, PointsMode } from '../../types/game';
import { DURATION_PRESETS } from './constants';
import type { DraftRound } from './types';
import { formatDurationLabel, SegmentedChoices } from './ui';

interface RoundRulesPanelProps {
  draft: DraftRound;
  disabled: boolean;
  rulesExpanded: boolean;
  canComplete: boolean;
  onToggleRules: () => void;
  onUpdateDraft: (patch: Partial<DraftRound>) => void;
}

/** Khối thời lượng + luật qua vòng / tính điểm / giới hạn suất của một vòng. */
export function RoundRulesPanel({
  draft: d,
  disabled,
  rulesExpanded,
  canComplete,
  onToggleRules,
  onUpdateDraft,
}: RoundRulesPanelProps) {
  return (
    <div className="rounded-xl bg-slate-950/60 border border-slate-800/90 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-slate-300 font-semibold">Thời lượng:</span>
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
            {DURATION_PRESETS.map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={disabled}
                onClick={() => onUpdateDraft({ durationSec: sec })}
                className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold transition cursor-pointer ${
                  d.durationSec === sec
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {formatDurationLabel(sec)}
              </button>
            ))}
          </div>
          <input
            type="number"
            min={5}
            max={1800}
            disabled={disabled}
            value={d.durationSec}
            onChange={(e) => onUpdateDraft({ durationSec: Number(e.target.value) })}
            className="w-16 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-center text-white font-mono text-xs font-bold"
          />
          <span className="text-[11px] text-slate-500">s</span>
        </div>

        <button
          type="button"
          onClick={onToggleRules}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-[11px] text-slate-300 cursor-pointer transition"
        >
          <Settings2 className="w-3.5 h-3.5 text-indigo-400" />
          <span>
            {canComplete && d.passMode === 'completion' ? 'Xong sớm' : 'Xếp hạng'} •{' '}
            {d.pointsMode === 'raw' ? 'Điểm thô' : '100→1'} •{' '}
            {d.quotaType === 'none'
              ? 'Không giới hạn'
              : d.quotaType === 'keep'
                ? `Giữ ${d.quotaValue}`
                : `Giữ ${d.quotaValue}%`}
          </span>
          <ChevronRight
            className={`w-3.5 h-3.5 text-cyan-400 transition-transform ${rulesExpanded ? 'rotate-90' : ''}`}
          />
        </button>
      </div>
      {rulesExpanded && (
        <div className="grid sm:grid-cols-3 gap-2.5 pt-2.5 border-t border-slate-800/70 text-xs">
          <SegmentedChoices
            label="Chế độ qua vòng"
            value={canComplete ? d.passMode : 'rank'}
            disabled={disabled || !canComplete}
            options={
              canComplete
                ? [{ value: 'rank', label: 'Xếp hạng' }, { value: 'completion', label: 'Xong sớm' }]
                : [{ value: 'rank', label: 'Xếp hạng' }]
            }
            onChange={(v) => onUpdateDraft({ passMode: v as PassMode })}
          />
          <SegmentedChoices
            label="Cách tính điểm"
            value={d.pointsMode}
            disabled={disabled}
            options={[
              { value: 'rank', label: 'Hạng (100→1)' },
              { value: 'raw', label: 'Điểm thô' },
            ]}
            onChange={(v) => onUpdateDraft({ pointsMode: v as PointsMode })}
          />
          <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-2.5 space-y-2">
            <span className="text-[11px] font-medium text-slate-300 block">Giới hạn suất</span>
            <div className="flex items-center gap-1.5">
              <select
                disabled={disabled}
                value={d.quotaType}
                onChange={(e) => onUpdateDraft({ quotaType: e.target.value as DraftRound['quotaType'] })}
                className="flex-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-[11px]"
              >
                <option value="none">Không giới hạn</option>
                <option value="keep">Giữ N người</option>
                <option value="keepPercent">Giữ theo %</option>
              </select>
              {d.quotaType !== 'none' && (
                <input
                  type="number"
                  min={1}
                  max={d.quotaType === 'keepPercent' ? 100 : 1000}
                  disabled={disabled}
                  value={d.quotaValue}
                  onChange={(e) => onUpdateDraft({ quotaValue: Number(e.target.value) })}
                  className="w-16 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-center text-white font-mono text-xs font-bold"
                />
              )}
            </div>
            {d.passMode === 'completion' && d.quotaType !== 'none' && (
              <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={d.endWhenFull}
                  onChange={(e) => onUpdateDraft({ endWhenFull: e.target.checked })}
                  className="rounded border-slate-600 bg-slate-900 text-cyan-500"
                />
                Kết thúc sớm khi đủ suất
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

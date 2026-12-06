import { Settings2 } from 'lucide-react';
import type { AdminRoundConfig, AdminSnapshot, GameCatalogItem } from '../../types/game';
import { RoundEditor } from '../RoundEditor';
import { LogsPanel } from './LogsPanel';
import { PlayersTable } from './PlayersTable';
import type { ConfirmFn, RunAction } from './types';
import type { PlayerFilter } from './useAdminController';

type AdminTab = 'players' | 'rounds' | 'logs';

interface AdminDetailTabsProps {
  snapshot: AdminSnapshot;
  games: GameCatalogItem[];
  tab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  filteredPlayers: AdminSnapshot['players'];
  search: string;
  onSearchChange: (value: string) => void;
  filter: PlayerFilter;
  onFilterChange: (filter: PlayerFilter) => void;
  runAction: RunAction;
  confirm: ConfirmFn;
  onSaveRounds: (rounds: AdminRoundConfig[]) => Promise<void>;
}

/** Thẻ chi tiết phòng với 3 tab: người chơi, cấu hình vòng và nhật ký. */
export function AdminDetailTabs({
  snapshot,
  games,
  tab,
  onTabChange,
  filteredPlayers,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  runAction,
  confirm,
  onSaveRounds,
}: AdminDetailTabsProps) {
  return (
    <div className="glass-card rounded-3xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => onTabChange('players')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
              tab === 'players' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Người chơi ({snapshot.players.length})
          </button>
          <button
            type="button"
            onClick={() => onTabChange('rounds')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
              tab === 'rounds' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" /> Cấu hình vòng ({snapshot.rounds.length})
          </button>
          <button
            type="button"
            onClick={() => onTabChange('logs')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'logs' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Nhật ký ({snapshot.logs.length})
          </button>
        </div>
      </div>

      {tab === 'players' && (
        <PlayersTable
          players={filteredPlayers}
          search={search}
          onSearchChange={onSearchChange}
          filter={filter}
          onFilterChange={onFilterChange}
          runAction={runAction}
          confirm={confirm}
        />
      )}

      {tab === 'rounds' && (
        <RoundEditor
          games={games}
          rounds={snapshot.rounds}
          roundIndex={snapshot.roundIndex}
          disabled={snapshot.phase !== 'lobby' && snapshot.phase !== 'result'}
          onSave={onSaveRounds}
        />
      )}

      {tab === 'logs' && <LogsPanel logs={snapshot.logs} />}
    </div>
  );
}

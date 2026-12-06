import type { FormEvent } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { RoomSummary } from '../../types/game';
import { PhaseBadge } from '../StatusBadge';

interface RoomsPanelProps {
  rooms: RoomSummary[];
  selectedCode?: string;
  newName: string;
  newCode: string;
  newMaxPlayers: number;
  creating: boolean;
  onNewNameChange: (value: string) => void;
  onNewCodeChange: (value: string) => void;
  onNewMaxPlayersChange: (value: number) => void;
  onCreate: (e: FormEvent) => void;
  onSelectRoom: (code: string) => void;
  onCloseRoom: (code: string) => void;
  onRefresh: () => void;
  onBackToPlayer: () => void;
  onLogout: () => void;
}

export function RoomsPanel({
  rooms,
  selectedCode,
  newName,
  newCode,
  newMaxPlayers,
  creating,
  onNewNameChange,
  onNewCodeChange,
  onNewMaxPlayersChange,
  onCreate,
  onSelectRoom,
  onCloseRoom,
  onRefresh,
  onBackToPlayer,
  onLogout,
}: RoomsPanelProps) {
  return (
    <div className="lg:col-span-4 space-y-4">
      <div className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-cyan-400" /> Tạo phòng mới
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToPlayer}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Chơi
            </button>
            <span className="text-slate-700">·</span>
            <button
              type="button"
              onClick={onLogout}
              className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
            >
              Đăng xuất
            </button>
          </div>
        </div>

        <form onSubmit={onCreate} className="space-y-3 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Tên phòng (tùy chọn)</label>
            <input
              type="text"
              maxLength={60}
              value={newName}
              onChange={(e) => onNewNameChange(e.target.value)}
              placeholder="VD: Giải Mùa Xuân 2026"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 items-end">
            <div className="flex flex-col justify-end">
              <label className="text-slate-400 block mb-1">Mã phòng 6 số</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={newCode}
                onChange={(e) => onNewCodeChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Trống = tự sinh"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono placeholder:normal-case placeholder:font-sans"
              />
            </div>
            <div className="flex flex-col justify-end">
              <label className="text-slate-400 block mb-1">Số người tối đa</label>
              <input
                type="number"
                min={2}
                max={300}
                value={newMaxPlayers}
                onChange={(e) => onNewMaxPlayersChange(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
          >
            {creating ? 'Đang tạo...' : 'Tạo phòng & chọn ngay'}
          </button>
        </form>
      </div>

      <div className="glass-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Danh sách phòng ({rooms.length})</h3>
          <button
            type="button"
            onClick={onRefresh}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            title="Làm mới"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {rooms.length === 0 ? (
          <div className="text-xs text-slate-500 text-center py-6">Chưa có phòng nào đang mở.</div>
        ) : (
          <div className="space-y-2">
            {rooms.map((r) => {
              const selected = selectedCode === r.code;
              return (
                <div
                  key={r.code}
                  onClick={() => onSelectRoom(r.code)}
                  className={`rounded-2xl p-3.5 border transition cursor-pointer space-y-2 ${
                    selected
                      ? 'bg-indigo-500/15 border-indigo-400/50'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                        {r.code}
                      </span>
                      <span className="text-sm font-bold text-white truncate">{r.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseRoom(r.code);
                      }}
                      className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      title="Đóng phòng"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <PhaseBadge phase={r.phase} />
                    <span className="font-mono">
                      {r.connected}/{r.players} online · V{Math.max(0, r.roundIndex + 1)}/{r.totalRounds}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

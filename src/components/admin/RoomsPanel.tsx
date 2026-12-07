import type { FormEvent } from 'react';
import {
  Dices,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type { RoomSummary } from '../../types/game';
import { PhaseBadge } from '../StatusBadge';
import {
  filterAdminRooms,
  formatRoomRoundSummary,
  generateRandomRoomPin,
  ROOM_CAPACITY_PRESETS,
  ROOM_NAME_SUGGESTIONS,
  sanitizeRoomCodeInput,
} from './utils';

interface RoomsPanelProps {
  rooms: RoomSummary[];
  selectedCode?: string;
  newName: string;
  newCode: string;
  newMaxPlayers: number;
  creating: boolean;
  roomSearch?: string;
  hasSavedTemplate?: boolean;
  onNewNameChange: (value: string) => void;
  onNewCodeChange: (value: string) => void;
  onNewMaxPlayersChange: (value: number) => void;
  onRoomSearchChange?: (value: string) => void;
  onRollCode?: () => void;
  onCreate: (e: FormEvent) => void;
  onSelectRoom: (code: string) => void;
  onCloseRoom: (code: string) => void;
  onRefresh: () => void;
  onBackToPlayer?: () => void;
  onLogout?: () => void;
}

export function RoomsPanel({
  rooms,
  selectedCode,
  newName,
  newCode,
  newMaxPlayers,
  creating,
  roomSearch = '',
  hasSavedTemplate = false,
  onNewNameChange,
  onNewCodeChange,
  onNewMaxPlayersChange,
  onRoomSearchChange,
  onRollCode,
  onCreate,
  onSelectRoom,
  onCloseRoom,
  onRefresh,
}: RoomsPanelProps) {
  const visibleRooms = filterAdminRooms(rooms, roomSearch);

  function handleRandomPinClick() {
    if (onRollCode) {
      onRollCode();
      return;
    }
    onNewCodeChange(generateRandomRoomPin());
  }

  return (
    <div className="lg:col-span-4 min-w-0 space-y-4">
      {/* Create Room Card */}
      <section aria-label="Tạo phòng mới" className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-cyan-400" />
              <span>Tạo phòng mới</span>
            </h2>
            {hasSavedTemplate && (
              <p className="text-[11px] text-cyan-300/90 mt-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>Tự áp dụng bộ vòng đã lưu gần nhất</span>
              </p>
            )}
          </div>
        </div>

        <form onSubmit={onCreate} className="space-y-3.5 text-xs">
          {/* Room Name + Quick Suggestions */}
          <div className="space-y-1.5">
            <label htmlFor="admin-room-name" className="text-slate-300 font-semibold block">
              Tên phòng
            </label>
            <input
              id="admin-room-name"
              type="text"
              maxLength={60}
              value={newName}
              onChange={(e) => onNewNameChange(e.target.value)}
              placeholder="VD: Giải Mùa Xuân 2026 (để trống = tự đặt)"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 outline-none text-white placeholder:text-slate-500 transition"
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-slate-500">Gợi ý nhanh:</span>
              {ROOM_NAME_SUGGESTIONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onNewNameChange(preset)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition cursor-pointer ${
                    newName === preset
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Room PIN with 1-click Randomizer */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="admin-room-code" className="text-slate-300 font-semibold">
                Mã phòng (PIN)
              </label>
              <span className="text-[11px] text-slate-500">Để trống = tự sinh</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="admin-room-code"
                type="text"
                inputMode="text"
                maxLength={12}
                value={newCode}
                onChange={(e) => onNewCodeChange(sanitizeRoomCodeInput(e.target.value))}
                placeholder="6 số hoặc A-Z (tự sinh)"
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 outline-none text-white font-mono tracking-wider tabular-nums placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-500 transition"
              />
              <button
                type="button"
                onClick={handleRandomPinClick}
                title="Tạo ngẫu nhiên mã 6 số"
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-cyan-300 whitespace-nowrap shrink-0 cursor-pointer transition"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Ngẫu nhiên</span>
              </button>
            </div>
          </div>

          {/* Max Players + Quick Presets */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="admin-room-max" className="text-slate-300 font-semibold">
                Số người tối đa
              </label>
              <span className="text-[11px] text-slate-500 font-mono tabular-nums">2 – 300</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-24 shrink-0">
                <Users className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-room-max"
                  type="number"
                  min={2}
                  max={300}
                  value={newMaxPlayers}
                  onChange={(e) => onNewMaxPlayersChange(Number(e.target.value))}
                  className="w-full pl-8 pr-2 py-2 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-cyan-400 outline-none text-white font-mono tabular-nums"
                />
              </div>
              <div className="flex flex-1 items-center gap-1 p-1 rounded-xl bg-slate-900/80 border border-slate-800">
                {ROOM_CAPACITY_PRESETS.map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => onNewMaxPlayersChange(cap)}
                    className={`flex-1 py-1.5 rounded-lg font-mono text-[11px] font-bold tabular-nums transition cursor-pointer ${
                      newMaxPlayers === cap
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {cap}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            data-testid="admin-create-room-btn"
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50 transition"
          >
            {creating ? 'Đang tạo phòng...' : 'Tạo phòng & mở điều khiển'}
          </button>
        </form>
      </section>

      {/* Open Rooms List */}
      <section aria-label="Danh sách phòng" className="glass-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white">
            Phòng đang mở <span className="text-slate-400 font-mono tabular-nums">({rooms.length})</span>
          </h3>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs font-medium text-slate-300 cursor-pointer transition"
            title="Làm mới danh sách phòng"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Làm mới</span>
          </button>
        </div>

        {rooms.length >= 3 && onRoomSearchChange && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={roomSearch}
              onChange={(e) => onRoomSearchChange(e.target.value)}
              placeholder="Tìm mã PIN hoặc tên phòng..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 focus:border-indigo-400 outline-none text-xs text-white placeholder:text-slate-500"
            />
          </div>
        )}

        {rooms.length === 0 ? (
          <div className="text-xs text-slate-400 text-center py-6 border-t border-white/5">
            Chưa có phòng nào đang mở. Tạo phòng ở khung phía trên để bắt đầu.
          </div>
        ) : visibleRooms.length === 0 ? (
          <div className="text-xs text-slate-400 text-center py-6 border-t border-white/5">
            Không tìm thấy phòng khớp từ khóa.
          </div>
        ) : (
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-0.5">
            {visibleRooms.map((r) => {
              const selected = selectedCode === r.code;
              return (
                <div
                  key={r.code}
                  className={`group flex items-stretch rounded-2xl border transition ${
                    selected
                      ? 'bg-indigo-500/14 border-indigo-400/60'
                      : 'bg-slate-900/65 border-white/8 hover:border-white/20'
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`admin-room-item-${r.code}`}
                    onClick={() => onSelectRoom(r.code)}
                    className="flex-1 min-w-0 text-left p-3.5 space-y-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-l-2xl"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-extrabold tracking-wider text-cyan-300 tabular-nums shrink-0">
                        {r.code}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-sm font-bold text-white truncate">{r.name}</span>
                      {r.locked && (
                        <Lock
                          className="w-3.5 h-3.5 text-amber-400 shrink-0"
                          aria-label="Phòng đang khóa"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-xs text-slate-400">
                      <div className="shrink-0 whitespace-nowrap">
                        <PhaseBadge phase={r.phase} />
                      </div>
                      <span className="font-mono tabular-nums whitespace-nowrap">
                        {r.connected}/{r.players} online ·{' '}
                        {formatRoomRoundSummary(r.roundIndex, r.totalRounds, r.phase)}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center pr-2">
                    <button
                      type="button"
                      onClick={() => onCloseRoom(r.code)}
                      aria-label={`Đóng phòng ${r.code}`}
                      title={`Đóng phòng ${r.code}`}
                      className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/15 cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

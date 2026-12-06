import { CheckCircle2, Lock, Users } from 'lucide-react';
import type { RoomCheckResult } from '../../types/game';
import { PhaseBadge } from '../StatusBadge';

interface RoomConfirmProps {
  room: RoomCheckResult;
  displayName: string;
  connected: boolean;
  joining: boolean;
  onDisplayNameChange: (value: string) => void;
  onChangeCode: () => void;
  onJoin: () => void;
}

/** Bước xác nhận phòng: hiển thị thông tin phòng trước khi vào. */
export function RoomConfirm({
  room,
  displayName,
  connected,
  joining,
  onDisplayNameChange,
  onChangeCode,
  onJoin,
}: RoomConfirmProps) {
  return (
    <div className="space-y-4 animate-pop">
      <div className="rounded-2xl bg-slate-900/80 border border-slate-700/70 p-4 flex items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {room.code}
            </span>
            {room.phase && <PhaseBadge phase={room.phase} />}
            {room.locked && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/30">
                <Lock className="w-3 h-3" /> Đã khóa
              </span>
            )}
          </div>
          <div className="text-base font-bold text-white truncate">{room.name}</div>
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-cyan-400" />
            <span>{room.players ?? 0} người trong phòng</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onChangeCode}
          className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 transition cursor-pointer shrink-0"
        >
          Đổi mã
        </button>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-400 block mb-1.5">
          Tên hiển thị trong phòng này
        </label>
        <input
          type="text"
          maxLength={24}
          value={displayName}
          onChange={(e) => onDisplayNameChange(e.target.value)}
          placeholder="Tên của bạn"
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 focus:border-indigo-500 outline-none text-sm text-white"
        />
      </div>

      <button
        type="button"
        disabled={!connected || joining}
        onClick={onJoin}
        className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
      >
        <CheckCircle2 className="w-4 h-4" />
        {joining ? 'Đang vào phòng...' : 'Vào phòng thi đấu'}
      </button>
    </div>
  );
}

import { Check, ChevronDown, ChevronUp, Copy, LogOut, Shield, Sparkles, Wifi, WifiOff } from 'lucide-react';
import type { MeRealtime, PlayerRoomState } from '../types/game';
import { PlayerStatusBadge } from './StatusBadge';

interface AppHeaderProps {
  roomState: PlayerRoomState | null;
  meLive: MeRealtime | null;
  mode: 'player' | 'admin';
  connected: boolean;
  isAdmin: boolean;
  isPlayingMode: boolean;
  headerExpanded: boolean;
  copiedCode: boolean;
  onCopyCode: () => void;
  onShowServerModal: () => void;
  onToggleAdmin: () => void;
  onLeaveRoom: () => void;
  onExpand: () => void;
  onCollapse: () => void;
  onBackToPlayer: () => void;
}

/** Thanh điều hướng trên cùng, tự thu gọn khi đang thi đấu. */
export function AppHeader({
  roomState,
  meLive,
  mode,
  connected,
  isAdmin,
  isPlayingMode,
  headerExpanded,
  copiedCode,
  onCopyCode,
  onShowServerModal,
  onToggleAdmin,
  onLeaveRoom,
  onExpand,
  onCollapse,
  onBackToPlayer,
}: AppHeaderProps) {
  return (
    <>
      {/* Pull-down handle tab khi đang chơi để ẩn header cho thoáng màn hình */}
      {isPlayingMode && !headerExpanded && (
        <div className="fixed top-0 left-1/2 -translate-x-1/2 z-50">
          <button
            type="button"
            onClick={onExpand}
            title="Kéo xuống thanh tiêu đề phòng"
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-b-xl bg-slate-900/90 hover:bg-slate-800 border border-t-0 border-slate-700/80 text-[11px] font-semibold text-slate-300 shadow-[0_6px_18px_rgba(0,0,0,0.45)] backdrop-blur-md cursor-pointer transition active:scale-95"
          >
            <ChevronDown className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-mono text-indigo-300">{roomState?.room.code}</span>
            <span
              className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-rose-400'}`}
            />
          </button>
        </div>
      )}

      {/* Top Navbar (ẩn khi đang chơi, mở lại khi nhấn kéo xuống) */}
      {(!isPlayingMode || headerExpanded) && (
        <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070b14]/90 backdrop-blur-xl animate-pop">
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (mode !== 'admin') onBackToPlayer();
                }}
                className="flex items-center gap-2 font-extrabold text-white tracking-tight cursor-pointer shrink-0"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <Sparkles className="w-4 h-4 text-slate-950" />
                </div>
                <span className="text-base">ArenaPlay</span>
              </button>

              {roomState && mode === 'player' && (
                <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-800 text-xs min-w-0">
                  <button
                    type="button"
                    onClick={onCopyCode}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 font-mono font-bold text-indigo-300 cursor-pointer shrink-0"
                    title="Copy mã phòng"
                  >
                    {roomState.room.code}
                    {copiedCode ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3 opacity-80" />
                    )}
                  </button>
                  <span className="hidden md:inline text-slate-400 truncate max-w-[160px]">{roomState.room.name}</span>
                  <span className="hidden sm:inline">
                    <PlayerStatusBadge status={meLive?.status ?? roomState.me.roundStatus} />
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onShowServerModal}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                  connected
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
                title="Cấu hình địa chỉ Server"
              >
                {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{connected ? 'Đã kết nối' : 'Mất kết nối'}</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={onToggleAdmin}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    mode === 'admin'
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  {mode === 'admin' ? 'Chế độ Người chơi' : 'Quản lý Admin'}
                </button>
              )}

              {roomState && mode === 'player' && (
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 text-xs font-semibold text-slate-300 hover:text-rose-200 transition cursor-pointer"
                  title="Rời phòng"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Rời phòng</span>
                </button>
              )}

              {isPlayingMode && (
                <button
                  type="button"
                  onClick={onCollapse}
                  title="Thu gọn thanh tiêu đề"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 cursor-pointer transition"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </header>
      )}
    </>
  );
}

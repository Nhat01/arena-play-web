import { ArrowLeft, LogOut, Plus, Settings2, Users } from 'lucide-react';
import type {
  AdminSnapshot,
  AuthConfig,
  GameCatalogItem,
  RoomSummary,
} from '../types/game';
import { socketClient } from '../lib/socket';
import { AdminLogin } from './admin/AdminLogin';
import { AdminDetailTabs } from './admin/AdminDetailTabs';
import { RoomControlPanel } from './admin/RoomControlPanel';
import { RoomsPanel } from './admin/RoomsPanel';
import { useAdminController } from './admin/useAdminController';

interface Props {
  connected: boolean;
  resuming?: boolean;
  authConfig: AuthConfig;
  isAdmin: boolean;
  games: GameCatalogItem[];
  rooms: RoomSummary[];
  snapshot: AdminSnapshot | null;
  onLoggedIn: (data: {
    games: GameCatalogItem[];
    rooms: RoomSummary[];
    adminToken?: string;
    provider?: 'google' | 'secret';
  }) => void;
  onLoggedOut: () => void;
  onSelectSnapshot: (snap: AdminSnapshot | null) => void;
  onPlayAsHost: (code: string) => void;
  onBackToPlayer: () => void;
}

export function AdminDashboard({
  connected,
  resuming = false,
  authConfig,
  isAdmin,
  games,
  rooms,
  snapshot,
  onLoggedIn,
  onLoggedOut,
  onSelectSnapshot,
  onPlayAsHost,
  onBackToPlayer,
}: Props) {
  const admin = useAdminController({ snapshot, onLoggedIn, onSelectSnapshot });

  if (!isAdmin) {
    return (
      <AdminLogin
        connected={connected}
        resuming={resuming}
        authConfig={authConfig}
        error={admin.error}
        secret={admin.secret}
        onSecretChange={admin.setSecret}
        loginLoading={admin.loginLoading}
        onSecretLogin={admin.handleSecretLogin}
        onGoogleAdmin={admin.handleGoogleAdmin}
        onBackToPlayer={onBackToPlayer}
      />
    );
  }

  const totalOnline = rooms.reduce((sum, r) => sum + (r.connected || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 space-y-5 animate-pop">
      {/* Top Admin Workspace Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="space-y-0.5">
          <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
            Quản trị giải đấu
          </h1>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
            <span>{rooms.length} phòng đang mở</span>
            <span aria-hidden="true">·</span>
            <span>{totalOnline} người đang trực tuyến</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToPlayer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
            <span>Giao diện chơi</span>
          </button>
          <button
            type="button"
            onClick={onLoggedOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <RoomsPanel
          rooms={rooms}
          selectedCode={snapshot?.code}
          newName={admin.newName}
          newCode={admin.newCode}
          newMaxPlayers={admin.newMaxPlayers}
          creating={admin.creating}
          roomSearch={admin.roomSearch}
          hasSavedTemplate={admin.hasSavedTemplate}
          onNewNameChange={admin.setNewName}
          onNewCodeChange={admin.setNewCode}
          onNewMaxPlayersChange={admin.setNewMaxPlayers}
          onRoomSearchChange={admin.setRoomSearch}
          onRollCode={admin.handleRollCode}
          onCreate={admin.handleCreateRoom}
          onSelectRoom={admin.handleSelectRoom}
          onCloseRoom={admin.handleCloseRoom}
          onRefresh={() => socketClient.emitAck('admin:listRooms')}
          onBackToPlayer={onBackToPlayer}
          onLogout={onLoggedOut}
        />

        <div className="lg:col-span-8 min-w-0 space-y-5">
          {!snapshot ? (
            <div className="glass-card rounded-3xl p-8 sm:p-12 text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300 mx-auto">
                <Settings2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="text-base font-extrabold text-white">
                  Chọn hoặc tạo một phòng để bắt đầu điều khiển
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Tạo phòng nhanh ở cột bên trái với mã 6 số, cấu hình các vòng thi đấu và theo dõi tiến độ từng thí sinh theo thời gian thực.
                </p>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 text-left max-w-xl mx-auto pt-2 border-t border-white/8 text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" /> 1. Tạo phòng
                  </div>
                  <p className="text-slate-400">Chọn sức chứa và tạo mã PIN 6 số tự động.</p>
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-indigo-300 flex items-center gap-1.5">
                    <Settings2 className="w-3.5 h-3.5" /> 2. Chỉnh vòng
                  </div>
                  <p className="text-slate-400">Tùy chọn trò chơi, thời lượng và số suất qua vòng.</p>
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> 3. Bắt đầu
                  </div>
                  <p className="text-slate-400">Chia sẻ link mời và bấm Bắt đầu đếm ngược.</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <RoomControlPanel
                snapshot={snapshot}
                countdownSec={admin.countdownSec}
                onCountdownSecChange={admin.setCountdownSec}
                runAction={admin.runAction}
                confirm={admin.confirm}
                copiedCode={admin.copiedCode}
                onCopy={admin.handleCopy}
                onPlayAsHost={onPlayAsHost}
                onExportCsv={admin.handleExportCsv}
              />

              <AdminDetailTabs
                snapshot={snapshot}
                games={games}
                tab={admin.tab}
                onTabChange={admin.setTab}
                filteredPlayers={admin.filteredPlayers}
                search={admin.search}
                onSearchChange={admin.setSearch}
                filter={admin.filter}
                onFilterChange={admin.setFilter}
                runAction={admin.runAction}
                confirm={admin.confirm}
                onSaveRounds={admin.handleSaveRounds}
              />
            </>
          )}
        </div>
      </div>

      {admin.confirmDialog}
    </div>
  );
}

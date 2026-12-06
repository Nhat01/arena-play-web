import { Settings2 } from 'lucide-react';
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
  authConfig: AuthConfig;
  isAdmin: boolean;
  games: GameCatalogItem[];
  rooms: RoomSummary[];
  snapshot: AdminSnapshot | null;
  onLoggedIn: (data: { games: GameCatalogItem[]; rooms: RoomSummary[]; adminToken?: string }) => void;
  onLoggedOut: () => void;
  onSelectSnapshot: (snap: AdminSnapshot | null) => void;
  onPlayAsHost: (code: string) => void;
  onBackToPlayer: () => void;
}

export function AdminDashboard({
  connected,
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

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 animate-pop">
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <RoomsPanel
          rooms={rooms}
          selectedCode={snapshot?.code}
          newName={admin.newName}
          newCode={admin.newCode}
          newMaxPlayers={admin.newMaxPlayers}
          creating={admin.creating}
          onNewNameChange={admin.setNewName}
          onNewCodeChange={admin.setNewCode}
          onNewMaxPlayersChange={admin.setNewMaxPlayers}
          onCreate={admin.handleCreateRoom}
          onSelectRoom={admin.handleSelectRoom}
          onCloseRoom={admin.handleCloseRoom}
          onRefresh={() => socketClient.emitAck('admin:listRooms')}
          onBackToPlayer={onBackToPlayer}
          onLogout={onLoggedOut}
        />

        <div className="lg:col-span-8 space-y-5">
          {!snapshot ? (
            <div className="glass-card rounded-3xl p-12 text-center space-y-2">
              <Settings2 className="w-10 h-10 text-slate-600 mx-auto" />
              <div className="text-base font-bold text-slate-300">Chọn hoặc tạo một phòng để điều khiển</div>
              <p className="text-xs text-slate-500">
                Bạn có thể thiết lập các vòng chơi, bắt đầu/kết thúc vòng, theo dõi tiến độ từng người và xuất CSV.
              </p>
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

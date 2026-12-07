import { useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type {
  AdminSnapshot,
  AuthConfig,
  GameCatalogItem,
  MeRealtime,
  PlayerRoomState,
  RoomSummary,
  RoundLeaderboard,
} from './types/game';
import {
  clearPlayerSession,
  getServerUrl,
  savePlayerSession,
  saveRefreshAuth,
  socketClient,
} from './lib/socket';
import { ToastContainer, toast } from './components/Toast';
import { JoinView } from './components/JoinView';
import { LobbyView } from './components/LobbyView';
import { CountdownView } from './components/CountdownView';
import { GameStage } from './games/GameStage';
import { ResultView } from './components/ResultView';
import { FinalView } from './components/FinalView';
import { AdminDashboard } from './components/AdminDashboard';
import { AppHeader } from './components/AppHeader';
import { ServerUrlModal } from './components/ServerUrlModal';
import { useArenaSocket } from './app/useArenaSocket';

const ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH || '/host-portal-k9x2').replace(/\/+$/, '');

export function App() {
  const initialQueryCode = new URLSearchParams(window.location.search).get('code') || '';
  const initialMode = window.location.pathname.replace(/\/+$/, '') === ADMIN_PATH ? 'admin' : 'player';

  const [mode, setMode] = useState<'player' | 'admin'>(initialMode);
  const [connected, setConnected] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(() => getServerUrl());
  const [showServerModal, setShowServerModal] = useState(false);

  const [authConfig, setAuthConfig] = useState<AuthConfig>({ google: null, quick: false });

  // Player state
  const [roomState, setRoomState] = useState<PlayerRoomState | null>(null);
  const [leaderboard, setLeaderboard] = useState<RoundLeaderboard | null>(null);
  const [meLive, setMeLive] = useState<MeRealtime | null>(null);
  const [bannerAlert, setBannerAlert] = useState<string | null>(null);
  const [prefillCode, setPrefillCode] = useState(initialQueryCode);
  const [copiedHeaderCode, setCopiedHeaderCode] = useState(false);
  const [socketRev, setSocketRev] = useState(0);
  const [headerExpanded, setHeaderExpanded] = useState(false);

  const isPlayingMode = mode === 'player' && roomState?.phase === 'playing';

  useEffect(() => {
    if (isPlayingMode) setHeaderExpanded(false);
  }, [isPlayingMode, roomState?.roundIndex]);

  // Admin state
  const [isAdmin, setIsAdmin] = useState(false);
  const [games, setGames] = useState<GameCatalogItem[]>([]);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [adminSnapshot, setAdminSnapshot] = useState<AdminSnapshot | null>(null);

  const sessionRef = useRef<{ code: string; token: string } | null>(null);

  useArenaSocket({
    socketRev,
    sessionRef,
    setConnected,
    setAuthConfig,
    setRoomState,
    setLeaderboard,
    setMeLive,
    setBannerAlert,
    setRooms,
    setAdminSnapshot,
  });

  function handleJoined(data: {
    playerId: string;
    token: string;
    refreshToken?: string;
    profile?: {
      name: string;
      email?: string | null;
      phone?: string | null;
      provider?: string | null;
      avatarUrl?: string | null;
    };
    code: string;
    state: PlayerRoomState;
  }) {
    setBannerAlert(null);
    sessionRef.current = { code: data.code, token: data.token };
    savePlayerSession({ code: data.code, token: data.token, name: data.state.me.name });
    if (data.refreshToken) {
      saveRefreshAuth({
        refreshToken: data.refreshToken,
        name: data.profile?.name ?? data.state.me.name,
        email: data.profile?.email ?? null,
        phone: data.profile?.phone ?? null,
        provider: data.profile?.provider ?? null,
        avatarUrl: data.profile?.avatarUrl ?? null,
      });
    }
    setRoomState(data.state);
    setLeaderboard(data.state.leaderboard ?? null);
    setMeLive(null);
    setMode('player');
    toast.success(`Đã vào phòng ${data.code}!`);
  }

  async function handleLeaveRoom() {
    await socketClient.emitAck('player:leave');
    clearPlayerSession();
    sessionRef.current = null;
    setRoomState(null);
    setLeaderboard(null);
    setMeLive(null);
    toast.info('Đã rời phòng.');
  }

  function handleChangeServer() {
    setShowServerModal(false);
    sessionRef.current = null;
    setRoomState(null);
    setIsAdmin(false);
    setAdminSnapshot(null);
    socketClient.reconnectWithNewUrl(serverUrlInput);
    setSocketRev((r) => r + 1);
  }

  function handleCopyCode() {
    if (!roomState) return;
    navigator.clipboard?.writeText(roomState.room.code);
    setCopiedHeaderCode(true);
    setTimeout(() => setCopiedHeaderCode(false), 1500);
  }

  return (
    <div className="min-h-screen bg-[#070b14] bg-arena flex flex-col">
      <AppHeader
        roomState={roomState}
        meLive={meLive}
        mode={mode}
        connected={connected}
        isAdmin={isAdmin}
        isPlayingMode={isPlayingMode}
        headerExpanded={headerExpanded}
        copiedCode={copiedHeaderCode}
        onCopyCode={handleCopyCode}
        onShowServerModal={() => setShowServerModal(true)}
        onToggleAdmin={() => setMode((m) => (m === 'admin' ? 'player' : 'admin'))}
        onLeaveRoom={handleLeaveRoom}
        onExpand={() => setHeaderExpanded(true)}
        onCollapse={() => setHeaderExpanded(false)}
        onBackToPlayer={() => setMode('player')}
      />

      {/* Global Alert Banner */}
      {bannerAlert && (
        <div className="max-w-4xl mx-auto px-4 pt-4 w-full">
          <div className="rounded-2xl bg-amber-500/15 border border-amber-500/35 px-4 py-3 text-sm text-amber-200 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              {bannerAlert}
            </span>
            <button
              type="button"
              onClick={() => setBannerAlert(null)}
              className="text-xs underline shrink-0 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {mode === 'admin' ? (
          <AdminDashboard
            connected={connected}
            authConfig={authConfig}
            isAdmin={isAdmin}
            games={games}
            rooms={rooms}
            snapshot={adminSnapshot}
            onLoggedIn={({ games: g, rooms: r }) => {
              setIsAdmin(true);
              setGames(g);
              setRooms(r);
            }}
            onLoggedOut={() => {
              setIsAdmin(false);
              setAdminSnapshot(null);
            }}
            onSelectSnapshot={setAdminSnapshot}
            onPlayAsHost={(code) => {
              setPrefillCode(code);
              setMode('player');
            }}
            onBackToPlayer={() => setMode('player')}
          />
        ) : !roomState ? (
          <JoinView
            connected={connected}
            authConfig={authConfig}
            initialCode={prefillCode}
            onJoined={handleJoined}
          />
        ) : roomState.phase === 'lobby' ? (
          <LobbyView state={roomState} connected={connected} />
        ) : roomState.phase === 'countdown' ? (
          <CountdownView state={roomState} />
        ) : roomState.phase === 'playing' && roomState.round ? (
          <GameStage
            round={roomState.round}
            roundIndex={roomState.roundIndex}
            totalRounds={roomState.totalRounds}
            me={roomState.me}
            meLive={meLive}
            leaderboard={leaderboard}
            onFinishedLocal={() => {
              setRoomState((prev) => (prev ? { ...prev, me: { ...prev.me, finished: true } } : prev));
            }}
          />
        ) : roomState.phase === 'result' && roomState.result ? (
          <ResultView result={roomState.result} myName={roomState.me.name} />
        ) : roomState.phase === 'final' && roomState.final ? (
          <FinalView finalResult={roomState.final} myName={roomState.me.name} />
        ) : (
          <LobbyView state={roomState} connected={connected} />
        )}
      </main>

      {showServerModal && (
        <ServerUrlModal
          serverUrlInput={serverUrlInput}
          onChangeServerUrl={setServerUrlInput}
          onClose={() => setShowServerModal(false)}
          onSave={handleChangeServer}
        />
      )}

      <ToastContainer />
    </div>
  );
}

export default App;

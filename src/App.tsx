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
  clearAdminToken,
  clearPlayerSession,
  getServerUrl,
  loadAdminToken,
  saveAdminToken,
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
  const currentPath = window.location.pathname.replace(/\/+$/, '');
  const initialMode = currentPath === ADMIN_PATH ? 'admin' : 'player';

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
  const [prefillCode] = useState(initialQueryCode);
  const [copiedHeaderCode, setCopiedHeaderCode] = useState(false);
  const [socketRev, setSocketRev] = useState(0);
  const [headerExpanded, setHeaderExpanded] = useState(false);

  const isPlayingMode = mode === 'player' && roomState?.phase === 'playing';

  useEffect(() => {
    if (isPlayingMode) setHeaderExpanded(false);
  }, [isPlayingMode, roomState?.roundIndex]);

  // Admin state
  const [isAdmin, setIsAdmin] = useState(false);
  const [resumingAdmin, setResumingAdmin] = useState(false);
  const [connectSeq, setConnectSeq] = useState(0);
  const [games, setGames] = useState<GameCatalogItem[]>([]);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [adminSnapshot, setAdminSnapshot] = useState<AdminSnapshot | null>(null);

  const sessionRef = useRef<{ code: string; token: string } | null>(null);
  const adminSessionTokenRef = useRef<string | null>(loadAdminToken());
  const selectedAdminCodeRef = useRef<string | null>(null);
  selectedAdminCodeRef.current = adminSnapshot?.code ?? null;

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
    onSocketConnected: () => setConnectSeq((c) => c + 1),
  });

  // Tự đăng nhập lại Admin khi kết nối/kết nối lại (lưu lâu dài nếu là Google Admin, trong bộ nhớ cho phiên hiện tại).
  useEffect(() => {
    if (!connected || connectSeq === 0) return;
    const token = adminSessionTokenRef.current ?? loadAdminToken();
    if (!token) return;
    let cancelled = false;
    setResumingAdmin(true);
    (async () => {
      const res = await socketClient.emitAck<{
        ok: boolean;
        games?: GameCatalogItem[];
        rooms?: RoomSummary[];
        provider?: 'google' | 'secret';
      }>('admin:resume', { adminToken: token });
      if (cancelled) return;
      setResumingAdmin(false);
      if (res?.ok && res.games && res.rooms) {
        adminSessionTokenRef.current = token;
        setIsAdmin(true);
        setGames(res.games);
        setRooms(res.rooms);
        const selectedCode = selectedAdminCodeRef.current;
        if (selectedCode) {
          const sel = await socketClient.emitAck<{ ok: boolean; snapshot?: AdminSnapshot }>(
            'admin:select',
            { code: selectedCode },
          );
          if (!cancelled && sel?.ok && sel.snapshot) {
            setAdminSnapshot(sel.snapshot);
          }
        }
      } else {
        clearAdminToken();
        adminSessionTokenRef.current = null;
        setIsAdmin(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [connected, connectSeq]);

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
    clearAdminToken();
    adminSessionTokenRef.current = null;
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

  /** Mở giao diện người chơi trong tab mới (giữ nguyên tab Admin đang chạy). */
  function openPlayerTab(code?: string) {
    const roomCode = code ?? roomState?.room.code ?? adminSnapshot?.code;
    const url = roomCode
      ? `${window.location.origin}/?code=${encodeURIComponent(roomCode)}`
      : `${window.location.origin}/`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  /** Mở bảng điều khiển Admin trong tab mới (giữ nguyên tab Người chơi đang chạy). */
  function openAdminTab() {
    window.open(`${window.location.origin}${ADMIN_PATH}`, '_blank', 'noopener,noreferrer');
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
        onToggleAdmin={() => (mode === 'admin' ? openPlayerTab() : openAdminTab())}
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
            resuming={resumingAdmin}
            authConfig={authConfig}
            isAdmin={isAdmin}
            games={games}
            rooms={rooms}
            snapshot={adminSnapshot}
            onLoggedIn={({ games: g, rooms: r, adminToken, provider }) => {
              setIsAdmin(true);
              setGames(g);
              setRooms(r);
              if (adminToken) {
                adminSessionTokenRef.current = adminToken;
                // Lưu token vào localStorage khi đăng nhập bằng Google Admin để lần sau không phải nhập mật khẩu.
                if (provider === 'google') {
                  saveAdminToken(adminToken);
                } else {
                  clearAdminToken();
                }
              }
            }}
            onLoggedOut={() => {
              clearAdminToken();
              adminSessionTokenRef.current = null;
              setIsAdmin(false);
              setAdminSnapshot(null);
            }}
            onSelectSnapshot={setAdminSnapshot}
            onPlayAsHost={(code) => openPlayerTab(code)}
            onBackToPlayer={() => openPlayerTab()}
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

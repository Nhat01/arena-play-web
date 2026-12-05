import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  LogOut,
  Server,
  Shield,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  AdminSnapshot,
  AuthConfig,
  FinalResult,
  GameCatalogItem,
  MeRealtime,
  PlayerRoomState,
  RoomSummary,
  RoundLeaderboard,
  RoundResult,
} from './types/game';
import {
  clearPlayerSession,
  getServerUrl,
  loadSavedPlayerSession,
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
import { PlayerStatusBadge } from './components/StatusBadge';

const ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH || '/host-portal-k9x2').replace(/\/+$/, '');

export function App() {
  const initialQueryCode = new URLSearchParams(window.location.search).get('code') || '';
  const initialMode = window.location.pathname.replace(/\/+$/, '') === ADMIN_PATH ? 'admin' : 'player';

  const [mode, setMode] = useState<'player' | 'admin'>(initialMode);
  const [connected, setConnected] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(() => getServerUrl());
  const [showServerModal, setShowServerModal] = useState(false);

  const [authConfig, setAuthConfig] = useState<AuthConfig>({ google: null, quick: true });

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

  useEffect(() => {
    const socket = socketClient.connect(getServerUrl());

    const onConnect = async () => {
      setConnected(true);
      await socketClient.syncClock();
      const cfg = await socketClient.emitAck<{ ok: boolean } & AuthConfig>('auth:config');
      if (cfg?.ok) {
        setAuthConfig({ google: cfg.google, quick: cfg.quick });
      }
      // Nguoi choi tu dong khoi phuc phien (sau reload hoac rot mang), Admin KHONG tu dang nhap lai
      const resumeTarget = sessionRef.current ?? loadSavedPlayerSession();
      if (resumeTarget) {
        const res = await socketClient.emitAck<{
          ok: boolean;
          playerId?: string;
          token?: string;
          refreshToken?: string;
          profile?: { name: string; email?: string | null; phone?: string | null; provider?: string | null };
          state?: PlayerRoomState;
        }>('player:join', {
          code: resumeTarget.code,
          token: resumeTarget.token,
        });
        if (res.ok && res.state && res.token) {
          sessionRef.current = { code: resumeTarget.code, token: res.token };
          savePlayerSession({ code: resumeTarget.code, token: res.token, name: res.state.me.name });
          if (res.refreshToken && res.profile) {
            saveRefreshAuth({ refreshToken: res.refreshToken, ...res.profile });
          }
          setRoomState(res.state);
          setLeaderboard(res.state.leaderboard ?? null);
        } else if (!sessionRef.current) {
          clearPlayerSession();
        }
      }
    };

    const onDisconnect = () => {
      setConnected(false);
    };

    const onLobby = (payload: { count: number }) => {
      setRoomState((prev) => (prev ? { ...prev, playersCount: payload.count } : prev));
    };

    const onPhase = (payload: {
      serverNow: number;
      phase: PlayerRoomState['phase'];
      roundIndex: number;
      totalRounds: number;
      round: PlayerRoomState['round'];
    }) => {
      setLeaderboard(null);
      setMeLive(null);
      setRoomState((prev) => {
        if (!prev) return prev;
        const participating =
          payload.phase === 'countdown' || payload.phase === 'playing'
            ? prev.me.status === 'active'
            : prev.me.participating;
        return {
          ...prev,
          serverNow: payload.serverNow,
          phase: payload.phase,
          roundIndex: payload.roundIndex,
          totalRounds: payload.totalRounds,
          round: payload.round,
          me: {
            ...prev.me,
            finished: false,
            roundScore: 0,
            participating,
            roundStatus: participating ? 'playing' : prev.me.roundStatus,
          },
        };
      });
    };

    const onLeaderboard = (payload: RoundLeaderboard) => {
      setLeaderboard(payload);
    };

    const onMe = (payload: MeRealtime) => {
      setMeLive(payload);
    };

    const onRoundResult = (payload: RoundResult) => {
      setRoomState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          phase: 'result',
          roundIndex: payload.roundIndex,
          totalRounds: payload.totalRounds,
          result: payload,
          me: {
            ...prev.me,
            status: payload.me.status,
            total: payload.me.total,
            rank: payload.me.totalRank,
          },
        };
      });
    };

    const onFinal = (payload: FinalResult) => {
      setRoomState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          phase: 'final',
          final: payload,
          me: {
            ...prev.me,
            status: payload.me.status,
            total: payload.me.total,
            rank: payload.me.totalRank,
          },
        };
      });
    };

    const onStateSync = (payload: PlayerRoomState) => {
      setRoomState(payload);
      setLeaderboard(payload.leaderboard ?? null);
      setMeLive(null);
    };

    const onKicked = () => {
      clearPlayerSession();
      sessionRef.current = null;
      setRoomState(null);
      setBannerAlert('Bạn đã bị Admin kick khỏi phòng.');
      toast.error('Bạn đã bị Admin kick khỏi phòng.');
    };

    const onSessionClosed = (payload: { reason?: string }) => {
      if (payload?.reason === 'replaced') {
        sessionRef.current = null;
        setRoomState(null);
        setBannerAlert('Tài khoản của bạn đã được mở trên một thiết bị hoặc tab khác.');
        toast.info('Phiên đã được chuyển sang tab/thiết bị khác.');
      } else if (payload?.reason === 'room_closed') {
        clearPlayerSession();
        sessionRef.current = null;
        setRoomState(null);
        setBannerAlert('Phòng thi đấu này đã được Admin đóng.');
        toast.info('Phòng thi đấu này đã đóng.');
      } else if (payload?.reason === 'reset') {
        clearPlayerSession();
        sessionRef.current = null;
        setRoomState(null);
        setBannerAlert('Admin đã reset và đóng toàn bộ phiên trong phòng.');
        toast.info('Admin đã reset phòng.');
      }
    };

    const onAdminRooms = (list: RoomSummary[]) => {
      setRooms(list);
    };

    const onAdminState = (snap: AdminSnapshot) => {
      setAdminSnapshot(snap);
    };

    const onAdminRoomClosed = (p: { code: string }) => {
      setAdminSnapshot((prev) => (prev?.code === p.code ? null : prev));
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('lobby', onLobby);
    socket.on('phase', onPhase);
    socket.on('leaderboard', onLeaderboard);
    socket.on('me', onMe);
    socket.on('round:result', onRoundResult);
    socket.on('final', onFinal);
    socket.on('state:sync', onStateSync);
    socket.on('kicked', onKicked);
    socket.on('session:closed', onSessionClosed);
    socket.on('admin:rooms', onAdminRooms);
    socket.on('admin:state', onAdminState);
    socket.on('admin:roomClosed', onAdminRoomClosed);

    if (socket.connected) onConnect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('lobby', onLobby);
      socket.off('phase', onPhase);
      socket.off('leaderboard', onLeaderboard);
      socket.off('me', onMe);
      socket.off('round:result', onRoundResult);
      socket.off('final', onFinal);
      socket.off('state:sync', onStateSync);
      socket.off('kicked', onKicked);
      socket.off('session:closed', onSessionClosed);
      socket.off('admin:rooms', onAdminRooms);
      socket.off('admin:state', onAdminState);
      socket.off('admin:roomClosed', onAdminRoomClosed);
    };
  }, [socketRev]);

  function handleJoined(data: {
    playerId: string;
    token: string;
    refreshToken?: string;
    profile?: { name: string; email?: string | null; phone?: string | null; provider?: string | null };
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

  return (
    <div className="min-h-screen bg-[#070b14] bg-arena flex flex-col">
      {/* Pull-down handle tab khi dang choi de an header cho thoang man hinh */}
      {isPlayingMode && !headerExpanded && (
        <div className="fixed top-0 left-1/2 -translate-x-1/2 z-50">
          <button
            type="button"
            onClick={() => setHeaderExpanded(true)}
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

      {/* Top Navbar (an khi dang choi, mo lai khi nhan keo xuong) */}
      {(!isPlayingMode || headerExpanded) && (
        <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070b14]/90 backdrop-blur-xl animate-pop">
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (mode !== 'admin') setMode('player');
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
                    onClick={() => {
                      navigator.clipboard?.writeText(roomState.room.code);
                      setCopiedHeaderCode(true);
                      setTimeout(() => setCopiedHeaderCode(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 font-mono font-bold text-indigo-300 cursor-pointer shrink-0"
                    title="Copy mã phòng"
                  >
                    {roomState.room.code}
                    {copiedHeaderCode ? (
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
                onClick={() => setShowServerModal(true)}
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
                  onClick={() => setMode((m) => (m === 'admin' ? 'player' : 'admin'))}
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
                  onClick={handleLeaveRoom}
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
                  onClick={() => setHeaderExpanded(false)}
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
          <LobbyView state={roomState} />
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
          <LobbyView state={roomState} />
        )}
      </main>

      {/* Server URL Modal */}
      {showServerModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-6 max-w-md w-full space-y-4 animate-pop">
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <Server className="w-5 h-5 text-cyan-400" /> Địa chỉ Backend Server
            </div>
            <p className="text-xs text-slate-400">
              Mặc định kết nối tới <code className="text-cyan-300">VITE_SERVER_URL</code> hoặc{' '}
              <code className="text-cyan-300">http://localhost:3000</code>. Bạn có thể đổi sang URL deploy thực tế.
            </p>
            <input
              type="url"
              value={serverUrlInput}
              onChange={(e) => setServerUrlInput(e.target.value)}
              placeholder="http://localhost:3000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowServerModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleChangeServer}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer"
              >
                Lưu & kết nối lại
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer />
    </div>
  );
}

export default App;

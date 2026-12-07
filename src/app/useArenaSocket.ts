import { useEffect, type Dispatch, type SetStateAction } from 'react';
import type {
  AdminSnapshot,
  AuthConfig,
  FinalResult,
  MeRealtime,
  PlayerRoomState,
  RoomSummary,
  RoundLeaderboard,
  RoundResult,
} from '../types/game';
import {
  clearPlayerSession,
  getServerUrl,
  loadSavedPlayerSession,
  savePlayerSession,
  saveRefreshAuth,
  socketClient,
} from '../lib/socket';
import { toast } from '../components/Toast';

interface UseArenaSocketOptions {
  socketRev: number;
  sessionRef: { current: { code: string; token: string } | null };
  setConnected: Dispatch<SetStateAction<boolean>>;
  setAuthConfig: Dispatch<SetStateAction<AuthConfig>>;
  setRoomState: Dispatch<SetStateAction<PlayerRoomState | null>>;
  setLeaderboard: Dispatch<SetStateAction<RoundLeaderboard | null>>;
  setMeLive: Dispatch<SetStateAction<MeRealtime | null>>;
  setBannerAlert: Dispatch<SetStateAction<string | null>>;
  setRooms: Dispatch<SetStateAction<RoomSummary[]>>;
  setAdminSnapshot: Dispatch<SetStateAction<AdminSnapshot | null>>;
  onSocketConnected?: () => void;
}

/** Gắn toàn bộ listener socket của phòng chơi và quản trị vào vòng đời App. */
export function useArenaSocket({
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
  onSocketConnected,
}: UseArenaSocketOptions) {
  useEffect(() => {
    const socket = socketClient.connect(getServerUrl());

    const onConnect = async () => {
      setConnected(true);
      onSocketConnected?.();
      await socketClient.syncClock();
      const cfg = await socketClient.emitAck<{ ok: boolean } & AuthConfig>('auth:config');
      if (cfg?.ok) {
        setAuthConfig({ google: cfg.google, quick: cfg.quick });
      }
      // Người chơi tự động khôi phục phiên (sau reload hoặc rớt mạng), Admin KHÔNG tự đăng nhập lại
      const resumeTarget = sessionRef.current ?? loadSavedPlayerSession();
      if (resumeTarget) {
        const res = await socketClient.emitAck<{
          ok: boolean;
          playerId?: string;
          token?: string;
          refreshToken?: string;
          profile?: {
            name: string;
            email?: string | null;
            phone?: string | null;
            provider?: string | null;
            avatarUrl?: string | null;
          };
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

    const onLobby = (payload: { count: number; players?: PlayerRoomState['players'] }) => {
      setRoomState((prev) =>
        prev
          ? { ...prev, playersCount: payload.count, ...(payload.players ? { players: payload.players } : {}) }
          : prev,
      );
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
        const nextRoundStatus = participating
          ? 'playing'
          : prev.me.status === 'eliminated'
            ? 'eliminated_earlier'
            : 'spectating';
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
            roundStatus: nextRoundStatus,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socketRev]);
}

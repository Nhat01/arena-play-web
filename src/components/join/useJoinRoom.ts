import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import type { PlayerRoomState, RoomCheckResult } from '../../types/game';
import type { SavedRefreshAuth } from '../../lib/socket';
import {
  clearPlayerSession,
  clearRefreshAuth,
  loadSavedPlayerSession,
  socketClient,
} from '../../lib/socket';
import { formatServerError } from '../../lib/errors';
import { toast } from '../Toast';
import { toSixDigits } from './codeUtils';
import type { JoinViewProps } from './types';

interface UseJoinRoomArgs {
  refreshAuth: SavedRefreshAuth | null;
  setRefreshAuth: (auth: SavedRefreshAuth | null) => void;
  initialCode: string;
  connected: boolean;
  setError: (message: string | null) => void;
  onJoined: JoinViewProps['onJoined'];
}

interface JoinResponse {
  ok: boolean;
  error?: string;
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
}

/** Quản lý nhập mã phòng 6 số, kiểm tra phòng và vào phòng. */
export function useJoinRoom({
  refreshAuth,
  setRefreshAuth,
  initialCode = '',
  connected,
  setError,
  onJoined,
}: UseJoinRoomArgs) {
  const [digits, setDigits] = useState<string[]>(() => toSixDigits(initialCode));
  const boxRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [checkedRoom, setCheckedRoom] = useState<RoomCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [joining, setJoining] = useState(false);
  const [savedSession, setSavedSession] = useState(() => loadSavedPlayerSession());
  const lastDefaultNameToken = useRef<string | null>(null);

  useEffect(() => {
    if (!refreshAuth) {
      lastDefaultNameToken.current = null;
      return;
    }
    // Chi dien ten mac dinh 1 lan cho moi phien dang nhap, de nguoi dung co the
    // xoa trang o nhap va go ten khac ma khong bi tu dong dien lai.
    if (lastDefaultNameToken.current === refreshAuth.refreshToken) return;
    lastDefaultNameToken.current = refreshAuth.refreshToken;
    setDisplayName(refreshAuth.name);
  }, [refreshAuth]);

  useEffect(() => {
    if (refreshAuth && initialCode && connected && !checkedRoom) {
      void handleCheckCode(undefined, initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshAuth, initialCode, connected]);

  const codeInput = digits.join('');

  async function handleCheckCode(e?: FormEvent, overrideCode?: string) {
    e?.preventDefault();
    if (!refreshAuth) {
      setError('Vui lòng đăng nhập trước khi vào phòng.');
      return;
    }
    const raw = (overrideCode ?? codeInput).trim().toUpperCase().replace(/[\s-]/g, '');
    if (!/^\d{6}$/.test(raw)) {
      setError('Mã phòng phải gồm đúng 6 chữ số.');
      return;
    }
    setError(null);
    setChecking(true);
    const res = await socketClient.emitAck<RoomCheckResult>('room:check', { code: raw });
    setChecking(false);
    if (!res.ok) {
      setCheckedRoom(null);
      setError(formatServerError(res.error));
      return;
    }
    if (res.code && /^\d{6}$/.test(res.code)) {
      setDigits(toSixDigits(res.code));
    }
    setCheckedRoom(res);
  }

  function handleDigitChange(idx: number, value: string) {
    const onlyDigits = value.replace(/\D/g, '');
    if (!onlyDigits) {
      setDigits((prev) => prev.map((d, i) => (i === idx ? '' : d)));
      return;
    }
    if (onlyDigits.length > 1) {
      const next = digits.slice();
      for (let k = 0; k < onlyDigits.length && idx + k < 6; k++) {
        next[idx + k] = onlyDigits[k];
      }
      setDigits(next);
      const focusIdx = Math.min(5, idx + onlyDigits.length);
      boxRefs.current[focusIdx]?.focus();
      const joined = next.join('');
      if (joined.length === 6 && connected && refreshAuth) {
        void handleCheckCode(undefined, joined);
      }
      return;
    }
    const next = digits.map((d, i) => (i === idx ? onlyDigits : d));
    setDigits(next);
    if (idx < 5) {
      boxRefs.current[idx + 1]?.focus();
    }
    const joined = next.join('');
    if (joined.length === 6 && connected && refreshAuth) {
      void handleCheckCode(undefined, joined);
    }
  }

  function handleDigitKeyDown(idx: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[idx]) {
        setDigits((prev) => prev.map((d, i) => (i === idx ? '' : d)));
      } else if (idx > 0) {
        setDigits((prev) => prev.map((d, i) => (i === idx - 1 ? '' : d)));
        boxRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      boxRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      e.preventDefault();
      boxRefs.current[idx + 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = toSixDigits(pasted);
    setDigits(next);
    const focusIdx = Math.min(5, pasted.length);
    boxRefs.current[focusIdx]?.focus();
    if (pasted.length === 6 && connected && refreshAuth) {
      void handleCheckCode(undefined, pasted);
    }
  }

  const emitJoin = useCallback(
    (payload: Record<string, unknown>) => socketClient.emitAck<JoinResponse>('player:join', payload),
    [],
  );

  async function handleJoinRoom() {
    if (!checkedRoom?.code || !refreshAuth) return;
    setError(null);
    setJoining(true);
    const res = await emitJoin({
      code: checkedRoom.code,
      name: displayName.trim() || undefined,
      auth: { type: 'refresh', refreshToken: refreshAuth.refreshToken },
    });
    setJoining(false);
    if (!res.ok || !res.playerId || !res.token || !res.state) {
      if (res.error === 'invalid_refresh_token') {
        clearRefreshAuth();
        setRefreshAuth(null);
        setCheckedRoom(null);
      }
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return;
    }
    onJoined({
      playerId: res.playerId,
      token: res.token,
      refreshToken: res.refreshToken,
      profile: res.profile,
      code: checkedRoom.code,
      state: res.state,
    });
  }

  async function handleResumeSaved() {
    if (!savedSession) return;
    setError(null);
    setJoining(true);
    const res = await emitJoin({ code: savedSession.code, token: savedSession.token });
    setJoining(false);
    if (!res.ok || !res.playerId || !res.token || !res.state) {
      clearPlayerSession();
      setSavedSession(null);
      setError('Phiên cũ không còn khả dụng hoặc phòng đã đóng. Hãy tham gia lại!');
      return;
    }
    onJoined({
      playerId: res.playerId,
      token: res.token,
      refreshToken: res.refreshToken,
      profile: res.profile,
      code: savedSession.code,
      state: res.state,
    });
  }

  function handleClearCode() {
    setDigits(Array(6).fill(''));
    setError(null);
    boxRefs.current[0]?.focus();
  }

  function handleChangeCode() {
    setCheckedRoom(null);
    setError(null);
  }

  function handleDismissSaved() {
    clearPlayerSession();
    setSavedSession(null);
  }

  /** Xóa toàn bộ trạng thái phòng khi đăng xuất tài khoản. */
  function resetRoomState() {
    clearPlayerSession();
    setSavedSession(null);
    setCheckedRoom(null);
    setDisplayName('');
  }

  return {
    digits,
    boxRefs,
    codeInput,
    checkedRoom,
    checking,
    displayName,
    setDisplayName,
    joining,
    savedSession,
    handleCheckCode,
    handleDigitChange,
    handleDigitKeyDown,
    handlePaste,
    handleJoinRoom,
    handleResumeSaved,
    handleClearCode,
    handleChangeCode,
    handleDismissSaved,
    resetRoomState,
  };
}

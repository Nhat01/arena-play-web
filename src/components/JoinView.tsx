import { useState, useEffect, useRef, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Gamepad2,
  Lock,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import type { AuthConfig, PlayerRoomState, RoomCheckResult } from '../types/game';
import {
  clearPlayerSession,
  clearRefreshAuth,
  loadRefreshAuth,
  loadSavedPlayerSession,
  saveRefreshAuth,
  socketClient,
} from '../lib/socket';
import { formatServerError } from '../lib/errors';
import { PhaseBadge } from './StatusBadge';
import { GoogleSignInButton } from './GoogleSignInButton';
import { toast } from './Toast';

interface Props {
  connected: boolean;
  authConfig: AuthConfig;
  initialCode?: string;
  onJoined: (data: {
    playerId: string;
    token: string;
    refreshToken?: string;
    profile?: { name: string; email?: string | null; phone?: string | null; provider?: string | null };
    code: string;
    state: PlayerRoomState;
  }) => void;
}

function toSixDigits(raw: string): string[] {
  const clean = raw.replace(/\D/g, '').slice(0, 6);
  return Array.from({ length: 6 }, (_, i) => clean[i] ?? '');
}

export function JoinView({ connected, authConfig, initialCode = '', onJoined }: Props) {
  const [refreshAuth, setRefreshAuth] = useState(() => loadRefreshAuth());
  const [authTab, setAuthTab] = useState<'quick' | 'google'>(() =>
    authConfig.quick ? 'quick' : 'google',
  );

  // Quick login form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);

  // Room code 6 digits
  const [digits, setDigits] = useState<string[]>(() => toSixDigits(initialCode));
  const boxRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [checkedRoom, setCheckedRoom] = useState<RoomCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [savedSession, setSavedSession] = useState(() => loadSavedPlayerSession());

  useEffect(() => {
    if (!authConfig.quick && authConfig.google) setAuthTab('google');
    else if (authConfig.quick && !authConfig.google) setAuthTab('quick');
  }, [authConfig]);

  useEffect(() => {
    if (refreshAuth && !displayName) {
      setDisplayName(refreshAuth.name);
    }
  }, [refreshAuth, displayName]);

  useEffect(() => {
    if (refreshAuth && initialCode && connected && !checkedRoom) {
      void handleCheckCode(undefined, initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshAuth, initialCode, connected]);

  const codeInput = digits.join('');

  async function handleQuickLogin(e: FormEvent) {
    e.preventDefault();
    if (!consent) {
      setError('Vui lòng đồng ý điều khoản thông tin để đăng nhập.');
      return;
    }
    setError(null);
    setLoggingIn(true);
    const res = await socketClient.emitAck<{
      ok: boolean;
      error?: string;
      refreshToken?: string;
      profile?: { name: string; email?: string | null; phone?: string | null; provider?: string | null };
    }>('auth:login', {
      auth: {
        type: 'quick',
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
      },
    });
    setLoggingIn(false);
    if (!res.ok || !res.refreshToken || !res.profile) {
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return;
    }
    const saved = { refreshToken: res.refreshToken, ...res.profile };
    saveRefreshAuth(saved);
    setRefreshAuth(saved);
    setDisplayName(res.profile.name);
    toast.success(`Đăng nhập thành công! Chào ${res.profile.name}`);
  }

  async function handleGoogleLogin(idToken: string) {
    setError(null);
    setLoggingIn(true);
    const res = await socketClient.emitAck<{
      ok: boolean;
      error?: string;
      refreshToken?: string;
      profile?: { name: string; email?: string | null; phone?: string | null; provider?: string | null };
    }>('auth:login', {
      auth: { type: 'google', idToken },
    });
    setLoggingIn(false);
    if (!res.ok || !res.refreshToken || !res.profile) {
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return;
    }
    const saved = { refreshToken: res.refreshToken, ...res.profile };
    saveRefreshAuth(saved);
    setRefreshAuth(saved);
    setDisplayName(res.profile.name);
    toast.success(`Đăng nhập Google thành công! Chào ${res.profile.name}`);
  }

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

  async function handleJoinRoom() {
    if (!checkedRoom?.code || !refreshAuth) return;
    setError(null);
    setJoining(true);
    const res = await socketClient.emitAck<{
      ok: boolean;
      error?: string;
      playerId?: string;
      token?: string;
      refreshToken?: string;
      profile?: { name: string; email?: string | null; phone?: string | null; provider?: string | null };
      state?: PlayerRoomState;
    }>('player:join', {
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
    const res = await socketClient.emitAck<{
      ok: boolean;
      error?: string;
      playerId?: string;
      token?: string;
      refreshToken?: string;
      profile?: { name: string; email?: string | null; phone?: string | null; provider?: string | null };
      state?: PlayerRoomState;
    }>('player:join', {
      code: savedSession.code,
      token: savedSession.token,
    });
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

  function handleLogoutAccount() {
    clearRefreshAuth();
    clearPlayerSession();
    setRefreshAuth(null);
    setSavedSession(null);
    setCheckedRoom(null);
    setDisplayName('');
    setError(null);
    toast.info('Đã đăng xuất tài khoản.');
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 grid lg:grid-cols-12 gap-8 items-center">
      {/* Left Hero Column */}
      <div className="lg:col-span-6 space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          Đấu trường WebSocket Realtime · 200+ người/phòng
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
          Thi đấu nhiều vòng.{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
            Tranh tài trực tiếp.
          </span>
        </h1>

        <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
          Đăng nhập tài khoản một lần để tham gia bất kỳ phòng thi đấu nào. Thử thách qua từng vòng Ghép hình, Nối thú
          Pikachu, Xếp gạch Tetris, Water Sort, Dò mìn, Sudoku và Tính nhẩm siêu tốc.
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="glass-panel rounded-2xl p-4 space-y-1">
            <div className="text-cyan-400 font-bold text-sm flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4" /> 8+ Mini-Game
            </div>
            <p className="text-xs text-slate-400">Tối ưu mượt mà cho cả PC lẫn điện thoại di động.</p>
          </div>
          <div className="glass-panel rounded-2xl p-4 space-y-1">
            <div className="text-emerald-400 font-bold text-sm flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Lưu phiên tự động
            </div>
            <p className="text-xs text-slate-400">Đăng nhập một lần, vào lại phòng tức thì kể cả khi F5.</p>
          </div>
        </div>
      </div>

      {/* Right Column: Login Tabs -> Room Entry */}
      <div className="lg:col-span-6 space-y-4">
        {savedSession && !checkedRoom && (
          <div className="glass-card rounded-2xl p-4 border-emerald-500/30 bg-emerald-950/20 flex items-center justify-between gap-4 animate-pop">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">Phiên phòng đang lưu</div>
              <div className="text-sm text-white font-semibold truncate mt-0.5">
                Phòng <span className="font-mono text-emerald-300">{savedSession.code}</span>
                {savedSession.name ? ` · ${savedSession.name}` : ''}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  clearPlayerSession();
                  setSavedSession(null);
                }}
                className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Bỏ
              </button>
              <button
                type="button"
                disabled={!connected || joining}
                onClick={handleResumeSaved}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${joining ? 'animate-spin' : ''}`} />
                Vào lại ngay
              </button>
            </div>
          </div>
        )}

        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-200 flex items-start gap-2.5 animate-pop">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* BƯỚC 1: CHƯA ĐĂNG NHẬP -> HIỂN THỊ 2 TAB ĐĂNG NHẬP */}
          {!refreshAuth ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-white">Đăng nhập để tham gia thi đấu</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Bạn cần đăng nhập tài khoản trước khi nhập mã phòng{initialCode ? ` (${initialCode})` : ''}.
                </p>
              </div>

              {/* 2 Tabs Dang nhap */}
              {(authConfig.quick || authConfig.google) && (
                <div className="grid grid-cols-2 rounded-2xl bg-slate-900/90 p-1 border border-slate-800">
                  <button
                    type="button"
                    disabled={!authConfig.quick}
                    onClick={() => {
                      setAuthTab('quick');
                      setError(null);
                    }}
                    className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-40 ${
                      authTab === 'quick'
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Đăng nhập nhanh
                  </button>
                  <button
                    type="button"
                    disabled={!authConfig.google}
                    onClick={() => {
                      setAuthTab('google');
                      setError(null);
                    }}
                    className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-40 ${
                      authTab === 'google'
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Đăng nhập Google
                  </button>
                </div>
              )}

              {authTab === 'google' && authConfig.google?.clientId ? (
                <div className="py-4 space-y-3 text-center">
                  <p className="text-xs text-slate-400">Sử dụng tài khoản Google để xác thực nhanh & bảo mật.</p>
                  <GoogleSignInButton clientId={authConfig.google.clientId} onCredential={handleGoogleLogin} />
                </div>
              ) : authConfig.quick ? (
                <form onSubmit={handleQuickLogin} className="space-y-4">
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-400 block mb-1.5">Tên hiển thị *</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          maxLength={24}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="VD: Minh Nhật"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 focus:border-indigo-500 outline-none text-sm text-white placeholder:text-slate-600"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-400 block mb-1.5">Email *</label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="ban@example.com"
                            className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 focus:border-indigo-500 outline-none text-sm text-white placeholder:text-slate-600"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-400 block mb-1.5">Số điện thoại *</label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="0912345678"
                            className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 focus:border-indigo-500 outline-none text-sm text-white placeholder:text-slate-600"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-slate-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 rounded border-slate-600 bg-slate-900 text-indigo-500 focus:ring-indigo-500"
                    />
                    <span>
                      Tôi đồng ý cung cấp tên, email và SĐT để ban tổ chức định danh người chơi và trao giải.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={!connected || loggingIn}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {loggingIn ? 'Đang đăng nhập...' : 'Đăng nhập tài khoản'}
                  </button>
                </form>
              ) : (
                <p className="text-sm text-amber-300 text-center py-4">
                  Server hiện chưa bật phương thức đăng nhập nào.
                </p>
              )}

              {/* Khu vuc ma phong dang khoa truoc khi dang nhap */}
              <div className="rounded-2xl bg-slate-900/50 border border-slate-800/80 p-3.5 flex items-center gap-3 text-xs text-slate-500">
                <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Ô nhập mã phòng 6 số sẽ mở ngay sau khi bạn đăng nhập tài khoản.</span>
              </div>
            </div>
          ) : (
            /* BƯỚC 2: ĐÃ ĐĂNG NHẬP -> HIỂN THỊ TÀI KHOẢN & Ô NHẬP MÃ PHÒNG 6 SỐ */
            <div className="space-y-5 animate-pop">
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Đã đăng nhập ({refreshAuth.provider === 'google' ? 'Google' : 'Nhanh'})
                  </div>
                  <div className="text-sm font-bold text-white truncate">{refreshAuth.name}</div>
                  {refreshAuth.email && <div className="text-xs text-slate-400 truncate">{refreshAuth.email}</div>}
                </div>
                <button
                  type="button"
                  onClick={handleLogoutAccount}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900/80 hover:bg-rose-500/20 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-rose-200 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" /> Đăng xuất
                </button>
              </div>

              {!checkedRoom ? (
                <form onSubmit={(e) => handleCheckCode(e)} className="space-y-5">
                  <div>
                    <h2 className="text-xl font-bold text-white">Nhập mã phòng thi đấu</h2>
                    <p className="text-sm text-slate-400 mt-1">Nhập mã phòng gồm 6 chữ số do Host cung cấp.</p>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Mã phòng (6 số)
                      </label>
                      {codeInput.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setDigits(Array(6).fill(''));
                            setError(null);
                            boxRefs.current[0]?.focus();
                          }}
                          className="text-xs text-slate-400 hover:text-white cursor-pointer"
                        >
                          Xóa hết
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-6 gap-2 sm:gap-3">
                      {digits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            boxRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          autoComplete="one-time-code"
                          maxLength={6}
                          autoFocus={idx === 0}
                          value={digit}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) => handleDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                          onPaste={handlePaste}
                          aria-label={`Số thứ ${idx + 1} của mã phòng`}
                          className={`h-14 sm:h-16 w-full rounded-2xl bg-slate-900/90 border-2 text-center font-mono text-2xl sm:text-3xl font-extrabold text-white outline-none transition ${
                            digit
                              ? 'border-indigo-500/80 shadow-[0_0_20px_rgba(99,102,241,0.18)]'
                              : 'border-slate-700/80 focus:border-cyan-400'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!connected || checking || codeInput.length < 6}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    {checking ? 'Đang kiểm tra...' : 'Kiểm tra mã phòng'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <div className="space-y-4 animate-pop">
                  <div className="rounded-2xl bg-slate-900/80 border border-slate-700/70 p-4 flex items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {checkedRoom.code}
                        </span>
                        {checkedRoom.phase && <PhaseBadge phase={checkedRoom.phase} />}
                        {checkedRoom.locked && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/30">
                            <Lock className="w-3 h-3" /> Đã khóa
                          </span>
                        )}
                      </div>
                      <div className="text-base font-bold text-white truncate">{checkedRoom.name}</div>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{checkedRoom.players ?? 0} người trong phòng</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCheckedRoom(null);
                        setError(null);
                      }}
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
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={refreshAuth.name}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 focus:border-indigo-500 outline-none text-sm text-white"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={!connected || joining}
                    onClick={handleJoinRoom}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {joining ? 'Đang vào phòng...' : 'Vào phòng thi đấu'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

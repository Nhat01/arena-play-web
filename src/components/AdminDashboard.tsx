import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  Copy,
  Download,
  Flag,
  KeyRound,
  Lock,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  Shield,
  Square,
  Trash2,
  Unlock,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  AdminRoundConfig,
  AdminSnapshot,
  AuthConfig,
  GameCatalogItem,
  RoomSummary,
} from '../types/game';
import {
  loadSavedRoundsTemplate,
  saveSavedRoundsTemplate,
  socketClient,
} from '../lib/socket';
import { formatServerError } from '../lib/errors';
import { PhaseBadge, PlayerStatusBadge } from './StatusBadge';
import { GoogleSignInButton } from './GoogleSignInButton';
import { RoundEditor } from './RoundEditor';
import { RoundTimer, formatDurationMs } from './ServerClock';
import { toast } from './Toast';
import { useConfirm } from './ConfirmDialog';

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
  const [secret, setSecret] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();

  // Create room form
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newMaxPlayers, setNewMaxPlayers] = useState(200);
  const [creating, setCreating] = useState(false);

  // Room controls
  const [countdownSec, setCountdownSec] = useState(5);
  const [tab, setTab] = useState<'players' | 'rounds' | 'logs'>('players');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'eliminated' | 'flagged'>('all');
  const [copiedCode, setCopiedCode] = useState<'code' | 'link' | null>(null);

  async function handleSecretLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoginLoading(true);
    const res = await socketClient.emitAck<{
      ok: boolean;
      error?: string;
      games?: GameCatalogItem[];
      rooms?: RoomSummary[];
      adminToken?: string;
    }>('admin:login', { secret });
    setLoginLoading(false);
    if (!res.ok || !res.games || !res.rooms) {
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return;
    }
    toast.success('Đã đăng nhập Admin!');
    onLoggedIn({ games: res.games, rooms: res.rooms, adminToken: res.adminToken });
  }

  async function handleGoogleAdmin(idToken: string) {
    setError(null);
    setLoginLoading(true);
    const res = await socketClient.emitAck<{
      ok: boolean;
      error?: string;
      games?: GameCatalogItem[];
      rooms?: RoomSummary[];
      adminToken?: string;
    }>('admin:login', { auth: { type: 'google', idToken } });
    setLoginLoading(false);
    if (!res.ok || !res.games || !res.rooms) {
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return;
    }
    toast.success('Đã đăng nhập Admin!');
    onLoggedIn({ games: res.games, rooms: res.rooms, adminToken: res.adminToken });
  }

  async function runAction(event: string, payload?: unknown, successMsg?: string) {
    setError(null);
    const res = await socketClient.emitAck<{ ok: boolean; error?: string; csv?: string }>(event, payload);
    if (!res.ok) {
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return res;
    }
    if (successMsg) toast.success(successMsg);
    return res;
  }

  async function handleCreateRoom(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    const res = await socketClient.emitAck<{
      ok: boolean;
      error?: string;
      code?: string;
      snapshot?: AdminSnapshot;
    }>('admin:createRoom', {
      name: newName.trim() || undefined,
      code: newCode.trim() || undefined,
      maxPlayers: Number(newMaxPlayers) || 200,
    });
    setCreating(false);
    if (!res.ok || !res.snapshot) {
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return;
    }
    setNewName('');
    setNewCode('');
    onSelectSnapshot(res.snapshot);

    const savedTemplate = loadSavedRoundsTemplate<AdminRoundConfig>();
    if (savedTemplate && savedTemplate.length > 0) {
      const setRes = await socketClient.emitAck<{ ok: boolean; error?: string }>('admin:setRounds', {
        rounds: savedTemplate,
      });
      if (setRes.ok) {
        toast.success(`Đã tạo phòng ${res.code} & tự động áp dụng cấu hình vòng trước đó!`);
        return;
      }
    }
    toast.success(`Đã tạo và chọn phòng ${res.code}`);
  }

  async function handleSelectRoom(code: string) {
    setError(null);
    const res = await socketClient.emitAck<{ ok: boolean; error?: string; snapshot?: AdminSnapshot }>('admin:select', {
      code,
    });
    if (!res.ok || !res.snapshot) {
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return;
    }
    onSelectSnapshot(res.snapshot);
  }

  async function handleCloseRoom(code: string) {
    const ok = await confirm({
      title: `Đóng phòng ${code}?`,
      description: 'Toàn bộ người chơi trong phòng sẽ bị ngắt kết nối và không thể vào lại bằng mã này.',
      confirmLabel: 'Đóng phòng',
      cancelLabel: 'Giữ lại',
      tone: 'danger',
    });
    if (!ok) return;
    const res = await runAction('admin:closeRoom', { code }, `Đã đóng phòng ${code}`);
    if (res.ok && snapshot?.code === code) {
      onSelectSnapshot(null);
    }
  }

  async function handleExportCsv() {
    const res = await runAction('admin:export');
    if (!res.ok || !res.csv) return;
    const blob = new Blob(['\uFEFF' + res.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `room-${snapshot?.code || 'export'}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Đã tải xuống file CSV kết quả!');
  }

  async function handleSaveRounds(upcoming: AdminRoundConfig[]) {
    const res = await runAction(
      'admin:setRounds',
      { rounds: upcoming },
      'Đã lưu cấu hình vòng (tự áp dụng khi tạo phòng mới)!',
    );
    if (res.ok) {
      saveSavedRoundsTemplate(upcoming);
    }
  }

  const filteredPlayers = useMemo(() => {
    if (!snapshot) return [];
    const q = search.trim().toLowerCase();
    return snapshot.players.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (filter === 'active') return p.status === 'active';
      if (filter === 'eliminated') return p.status === 'eliminated';
      if (filter === 'flagged') return p.flags > 0 || !!p.cheatBlocked || (p.flagsTotal ?? 0) > 0;
      return true;
    });
  }, [snapshot, search, filter]);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 animate-pop">
        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-white">Đăng nhập Admin</h2>
                <p className="text-xs text-slate-400">Quản lý phòng & điều khiển giải đấu</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToPlayer}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              ← Về sảnh
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSecretLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1.5">ADMIN_SECRET</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="Nhập mã bí mật Admin..."
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-indigo-500 outline-none text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!connected || loginLoading}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition cursor-pointer disabled:opacity-50"
            >
              {loginLoading ? 'Đang xác thực...' : 'Đăng nhập bảng điều khiển'}
            </button>
          </form>

          {authConfig.google?.clientId && (
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="text-center text-xs text-slate-500">Hoặc dùng Google Admin (nằm trong ADMIN_EMAILS)</div>
              <GoogleSignInButton
                clientId={authConfig.google.clientId}
                onCredential={handleGoogleAdmin}
                label="signin_with"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6 animate-pop">
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Rooms Manager */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" /> Tạo phòng mới
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onBackToPlayer}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Chơi
                </button>
                <span className="text-slate-700">·</span>
                <button
                  type="button"
                  onClick={onLoggedOut}
                  className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  Đăng xuất
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Tên phòng (tùy chọn)</label>
                <input
                  type="text"
                  maxLength={60}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="VD: Giải Mùa Xuân 2026"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5 items-end">
                <div className="flex flex-col justify-end">
                  <label className="text-slate-400 block mb-1">Mã phòng 6 số</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Trống = tự sinh"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono placeholder:normal-case placeholder:font-sans"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <label className="text-slate-400 block mb-1">Số người tối đa</label>
                  <input
                    type="number"
                    min={2}
                    max={300}
                    value={newMaxPlayers}
                    onChange={(e) => setNewMaxPlayers(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={creating}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {creating ? 'Đang tạo...' : 'Tạo phòng & chọn ngay'}
              </button>
            </form>
          </div>

          <div className="glass-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Danh sách phòng ({rooms.length})</h3>
              <button
                type="button"
                onClick={() => socketClient.emitAck('admin:listRooms')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Làm mới"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {rooms.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-6">Chưa có phòng nào đang mở.</div>
            ) : (
              <div className="space-y-2">
                {rooms.map((r) => {
                  const selected = snapshot?.code === r.code;
                  return (
                    <div
                      key={r.code}
                      onClick={() => handleSelectRoom(r.code)}
                      className={`rounded-2xl p-3.5 border transition cursor-pointer space-y-2 ${
                        selected
                          ? 'bg-indigo-500/15 border-indigo-400/50'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                            {r.code}
                          </span>
                          <span className="text-sm font-bold text-white truncate">{r.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCloseRoom(r.code);
                          }}
                          className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          title="Đóng phòng"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <PhaseBadge phase={r.phase} />
                        <span className="font-mono">
                          {r.connected}/{r.players} online · V{Math.max(0, r.roundIndex + 1)}/{r.totalRounds}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Selected Room Control Center */}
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
              {/* Room Control Header */}
              <div className="glass-card rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-extrabold px-2.5 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {snapshot.code}
                      </span>
                      <PhaseBadge phase={snapshot.phase} />
                      {snapshot.locked && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          <Lock className="w-3 h-3" /> Đã khóa
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(snapshot.code);
                          setCopiedCode('code');
                          setTimeout(() => setCopiedCode(null), 1500);
                        }}
                        className="text-xs px-2.5 py-0.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/35 text-indigo-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode === 'code' ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedCode === 'code' ? 'Đã copy mã' : 'Copy mã phòng'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}/?code=${encodeURIComponent(snapshot.code)}`;
                          navigator.clipboard?.writeText(url);
                          setCopiedCode('link');
                          setTimeout(() => setCopiedCode(null), 1500);
                        }}
                        className="text-xs px-2.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode === 'link' ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedCode === 'link' ? 'Đã copy link' : 'Link mời'}
                      </button>
                    </div>
                    <h2 className="text-xl font-extrabold text-white">{snapshot.name}</h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPlayAsHost(snapshot.code)}
                      className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold cursor-pointer"
                    >
                      Vào chơi cùng phòng
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          'admin:lock',
                          { locked: !snapshot.locked },
                          snapshot.locked ? 'Đã mở khóa phòng' : 'Đã khóa phòng',
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      {snapshot.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      {snapshot.locked ? 'Mở khóa' : 'Khóa phòng'}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-emerald-300 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Xuất CSV
                    </button>
                  </div>
                </div>

                {/* Live Timer when countdown/playing */}
                {snapshot.current && (snapshot.phase === 'countdown' || snapshot.phase === 'playing') && (
                  <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5">
                    <div className="text-xs text-slate-400 mb-1.5">
                      Vòng {snapshot.roundIndex + 1}/{snapshot.rounds.length}:{' '}
                      <strong className="text-white">{snapshot.current.label}</strong>
                    </div>
                    <RoundTimer
                      startAt={snapshot.phase === 'countdown' ? snapshot.serverNow : snapshot.current.startAt}
                      endAt={snapshot.phase === 'countdown' ? snapshot.current.startAt : snapshot.current.endAt}
                    />
                  </div>
                )}

                {/* Phase Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800/80">
                  {(snapshot.phase === 'lobby' || snapshot.phase === 'result') && (
                    <>
                      <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs">
                        <span className="text-slate-400">Đếm ngược:</span>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={countdownSec}
                          onChange={(e) => setCountdownSec(Number(e.target.value))}
                          className="w-12 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                        />
                        <span className="text-slate-500">s</span>
                      </div>

                      {snapshot.roundIndex + 1 < snapshot.rounds.length && (
                        <button
                          type="button"
                          onClick={() => runAction('admin:startNext', { countdownSec }, 'Bắt đầu vòng tiếp theo!')}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          {snapshot.phase === 'lobby'
                            ? 'Bắt đầu Vòng 1'
                            : `Bắt đầu Vòng ${snapshot.roundIndex + 2}`}
                        </button>
                      )}

                      {snapshot.phase === 'result' && (
                        <button
                          type="button"
                          onClick={() => runAction('admin:finish', {}, 'Đã chốt kết quả chung cuộc!')}
                          className="px-4 py-2 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Chốt Chung Cuộc
                        </button>
                      )}
                    </>
                  )}

                  {snapshot.phase === 'countdown' && (
                    <button
                      type="button"
                      onClick={() => runAction('admin:cancel', {}, 'Đã hủy đếm ngược')}
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Hủy đếm ngược
                    </button>
                  )}

                  {snapshot.phase === 'playing' && (
                    <button
                      type="button"
                      onClick={() => runAction('admin:endRound', {}, 'Đã kết thúc vòng')}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" /> Kết thúc vòng ngay
                    </button>
                  )}

                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({
                          title: 'Reset điểm & vòng?',
                          description:
                            'Điểm, lịch sử vòng và bảng xếp hạng sẽ bị xoá. Người chơi vẫn ở lại phòng và quay về sảnh chờ.',
                          confirmLabel: 'Reset (giữ người)',
                          tone: 'warning',
                        });
                        if (ok) {
                          runAction('admin:reset', { kickAll: false }, 'Đã reset phòng về sảnh chờ');
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset (giữ người)
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({
                          title: 'Reset phòng & kick toàn bộ?',
                          description:
                            'Tất cả người chơi sẽ bị đưa ra khỏi phòng, điểm và lịch sử vòng bị xoá sạch. Hành động này không thể hoàn tác.',
                          confirmLabel: 'Reset & kick hết',
                          tone: 'danger',
                        });
                        if (ok) {
                          runAction('admin:reset', { kickAll: true }, 'Đã reset & kick toàn bộ');
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer"
                    >
                      Reset & Kick hết
                    </button>
                  </div>
                </div>

                {/* Live Counters */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
                    <div className="text-[11px] text-slate-400">Tổng người</div>
                    <div className="font-mono text-lg font-extrabold text-white">{snapshot.counts.total}</div>
                  </div>
                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
                    <div className="text-[11px] text-slate-400">Đang online</div>
                    <div className="font-mono text-lg font-extrabold text-cyan-300">{snapshot.counts.connected}</div>
                  </div>
                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
                    <div className="text-[11px] text-slate-400">Còn thi đấu</div>
                    <div className="font-mono text-lg font-extrabold text-emerald-300">{snapshot.counts.active}</div>
                  </div>
                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
                    <div className="text-[11px] text-slate-400">Bị loại</div>
                    <div className="font-mono text-lg font-extrabold text-rose-300">{snapshot.counts.eliminated}</div>
                  </div>
                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2.5">
                    <div className="text-[11px] text-slate-400">Đã nộp vòng</div>
                    <div className="font-mono text-lg font-extrabold text-indigo-300">{snapshot.counts.finished}</div>
                  </div>
                </div>
              </div>

              {/* Detail Tabs */}
              <div className="glass-card rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setTab('players')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                        tab === 'players' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" /> Người chơi ({snapshot.players.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('rounds')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                        tab === 'rounds' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Settings2 className="w-3.5 h-3.5" /> Cấu hình vòng ({snapshot.rounds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('logs')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        tab === 'logs' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Nhật ký ({snapshot.logs.length})
                    </button>
                  </div>
                </div>

                {tab === 'players' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Tìm tên người chơi..."
                          className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                        />
                      </div>
                      <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value as typeof filter)}
                        className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                      >
                        <option value="all">Tất cả</option>
                        <option value="active">Còn sống</option>
                        <option value="eliminated">Bị loại</option>
                        <option value="flagged">Có cảnh báo / bị chặn</option>
                      </select>
                    </div>

                    <div className="overflow-x-auto max-h-[440px]">
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-slate-950/95">
                          <tr className="text-left text-slate-400 uppercase border-b border-slate-800">
                            <th className="py-2 px-2">Người chơi</th>
                            <th className="py-2 px-2">Trạng thái</th>
                            <th className="py-2 px-2">Tiến độ</th>
                            <th className="py-2 px-2 text-right">Điểm vòng</th>
                            <th className="py-2 px-2 text-right">Tổng TG</th>
                            <th className="py-2 px-2 text-right">Tổng</th>
                            <th className="py-2 px-2 text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {filteredPlayers.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-900/50">
                              <td className="py-2 px-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`w-2 h-2 rounded-full shrink-0 ${
                                      p.connected ? 'bg-emerald-400' : 'bg-slate-600'
                                    }`}
                                  />
                                  <span className="font-semibold text-white">{p.name}</span>
                                  {p.isHost && (
                                    <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-bold">
                                      HOST
                                    </span>
                                  )}
                                  {p.cheatBlocked && (
                                    <span
                                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-600/30 text-rose-200 text-[10px] font-bold"
                                      title={`Đã chặn nộp điểm${p.lastFlag ? `: ${p.lastFlag}` : ''}`}
                                    >
                                      <Ban className="w-2.5 h-2.5" /> ĐÃ CHẶN
                                    </span>
                                  )}
                                  {p.flags > 0 && (
                                    <span
                                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-mono"
                                      title={`Cảnh báo trong vòng này${p.lastFlag ? `: ${p.lastFlag}` : ''}${
                                        p.flagsTotal ? ` · tổng cả giải: ${p.flagsTotal}` : ''
                                      }`}
                                    >
                                      <Flag className="w-2.5 h-2.5" /> {p.flags}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2 px-2">
                                <PlayerStatusBadge status={p.roundStatus} />
                              </td>
                              <td className="py-2 px-2 w-32">
                                <div className="flex items-center gap-1.5">
                                  <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden">
                                    <div
                                      className="h-full bg-cyan-400 rounded-full"
                                      style={{ width: `${Math.round(p.progress * 100)}%` }}
                                    />
                                  </div>
                                  <span className="font-mono text-[10px] text-slate-400 w-8 text-right">
                                    {Math.round(p.progress * 100)}%
                                  </span>
                                </div>
                              </td>
                              <td className="py-2 px-2 text-right font-mono text-cyan-300">{p.roundScore}</td>
                              <td className="py-2 px-2 text-right font-mono text-emerald-300">
                                {formatDurationMs(p.totalTimeMs)}
                              </td>
                              <td className="py-2 px-2 text-right font-mono font-bold text-indigo-300">{p.total}</td>
                              <td className="py-2 px-2 text-right">
                                <div className="inline-flex items-center gap-1">
                                  {p.status === 'eliminated' && (
                                    <button
                                      type="button"
                                      onClick={() => runAction('admin:revive', { playerId: p.id }, `Đã hồi sinh ${p.name}`)}
                                      className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 cursor-pointer"
                                      title="Hồi sinh cho chơi tiếp"
                                    >
                                      <UserCheck className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const ok = await confirm({
                                        title: `Kick ${p.name}?`,
                                        description:
                                          'Người chơi này sẽ bị ngắt kết nối và không thể vào lại phòng bằng tài khoản hiện tại.',
                                        confirmLabel: 'Kick & cấm',
                                        tone: 'danger',
                                      });
                                      if (ok) {
                                        runAction('admin:kick', { playerId: p.id }, `Đã kick ${p.name}`);
                                      }
                                    }}
                                    className="px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                                    title="Kick & cấm vào lại"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {filteredPlayers.length === 0 && (
                            <tr>
                              <td colSpan={7} className="py-8 text-center text-slate-500">
                                Không có người chơi nào khớp bộ lọc.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {tab === 'rounds' && (
                  <RoundEditor
                    games={games}
                    rounds={snapshot.rounds}
                    roundIndex={snapshot.roundIndex}
                    disabled={snapshot.phase !== 'lobby' && snapshot.phase !== 'result'}
                    onSave={handleSaveRounds}
                  />
                )}

                {tab === 'logs' && (
                  <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 max-h-80 overflow-y-auto font-mono text-xs space-y-1.5">
                    {snapshot.logs.length === 0 ? (
                      <div className="text-slate-500">Chưa có nhật ký.</div>
                    ) : (
                      snapshot.logs
                        .slice()
                        .reverse()
                        .map((l, i) => (
                          <div key={i} className="text-slate-300">
                            <span className="text-slate-500 mr-2">
                              [{new Date(l.t).toLocaleTimeString('vi-VN')}]
                            </span>
                            {l.msg}
                          </div>
                        ))
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {confirmDialog}
    </div>
  );
}

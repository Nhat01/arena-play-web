import { useMemo, useState, type FormEvent } from 'react';
import type {
  AdminRoundConfig,
  AdminSnapshot,
  GameCatalogItem,
  RoomSummary,
} from '../../types/game';
import {
  clampAdminCountdown,
  loadAdminCountdown,
  loadSavedRoundsTemplate,
  saveAdminCountdown,
  saveSavedRoundsTemplate,
  socketClient,
} from '../../lib/socket';
import { formatServerError } from '../../lib/errors';
import { toast } from '../Toast';
import { useConfirm } from '../ConfirmDialog';
import type { RunAction } from './types';
import { generateRandomRoomPin } from './utils';

export type PlayerFilter = 'all' | 'active' | 'eliminated' | 'flagged';

interface UseAdminControllerArgs {
  snapshot: AdminSnapshot | null;
  onLoggedIn: (data: {
    games: GameCatalogItem[];
    rooms: RoomSummary[];
    adminToken?: string;
    provider?: 'google' | 'secret';
  }) => void;
  onSelectSnapshot: (snap: AdminSnapshot | null) => void;
}

/** Gom toàn bộ state + thao tác async của bảng điều khiển Admin. */
export function useAdminController({
  snapshot,
  onLoggedIn,
  onSelectSnapshot,
}: UseAdminControllerArgs) {
  const [secret, setSecret] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();

  // Form tạo phòng
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newMaxPlayers, setNewMaxPlayers] = useState(200);
  const [creating, setCreating] = useState(false);
  const [roomSearch, setRoomSearch] = useState('');

  // Điều khiển phòng
  const [countdownSec, setCountdownSecState] = useState(() => loadAdminCountdown());
  function setCountdownSec(value: number) {
    const next = clampAdminCountdown(value);
    setCountdownSecState(next);
    saveAdminCountdown(next);
  }
  const [tab, setTab] = useState<'players' | 'rounds' | 'logs'>('players');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<PlayerFilter>('all');
  const [copiedCode, setCopiedCode] = useState<'code' | 'link' | null>(null);

  const hasSavedTemplate = useMemo(() => {
    const saved = loadSavedRoundsTemplate<AdminRoundConfig>();
    return !!(saved && saved.length > 0);
  }, [snapshot]);

  function handleRollCode() {
    setNewCode(generateRandomRoomPin());
  }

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
    onLoggedIn({ games: res.games, rooms: res.rooms, adminToken: res.adminToken, provider: 'secret' });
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
    onLoggedIn({ games: res.games, rooms: res.rooms, adminToken: res.adminToken, provider: 'google' });
  }

  const runAction: RunAction = async (event, payload, successMsg) => {
    setError(null);
    const res = await socketClient.emitAck<{ ok: boolean; error?: string; csv?: string }>(
      event,
      payload,
    );
    if (!res.ok) {
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return res;
    }
    if (successMsg) toast.success(successMsg);
    return res;
  };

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
    const res = await socketClient.emitAck<{
      ok: boolean;
      error?: string;
      snapshot?: AdminSnapshot;
    }>('admin:select', {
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
      description:
        'Toàn bộ người chơi trong phòng sẽ bị ngắt kết nối và không thể vào lại bằng mã này.',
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

  function handleCopy(kind: 'code' | 'link') {
    if (!snapshot) return;
    const text =
      kind === 'code'
        ? snapshot.code
        : `${window.location.origin}/?code=${encodeURIComponent(snapshot.code)}`;
    navigator.clipboard?.writeText(text);
    setCopiedCode(kind);
    setTimeout(() => setCopiedCode(null), 1500);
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

  return {
    error,
    secret,
    setSecret,
    loginLoading,
    confirm,
    confirmDialog,
    newName,
    setNewName,
    newCode,
    setNewCode,
    newMaxPlayers,
    setNewMaxPlayers,
    creating,
    roomSearch,
    setRoomSearch,
    hasSavedTemplate,
    handleRollCode,
    countdownSec,
    setCountdownSec,
    tab,
    setTab,
    search,
    setSearch,
    filter,
    setFilter,
    copiedCode,
    filteredPlayers,
    handleSecretLogin,
    handleGoogleAdmin,
    runAction,
    handleCreateRoom,
    handleSelectRoom,
    handleCloseRoom,
    handleExportCsv,
    handleSaveRounds,
    handleCopy,
  };
}

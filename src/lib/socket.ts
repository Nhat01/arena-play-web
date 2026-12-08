import { io, Socket } from 'socket.io-client';

const DEFAULT_URL =
  import.meta.env.VITE_SERVER_URL ||
  (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
const SERVER_URL_STORAGE = 'arenaplay_server_url';
const PLAYER_SESSION_STORAGE = 'arenaplay_player_session';
const REFRESH_AUTH_STORAGE = 'arenaplay_refresh_auth';
const ADMIN_TOKEN_STORAGE = 'arenaplay_admin_token';
const SAVED_ROUNDS_STORAGE = 'arenaplay_saved_rounds';
const ADMIN_COUNTDOWN_STORAGE = 'arenaplay_admin_countdown';
const DEFAULT_COUNTDOWN_SEC = 5;
const MIN_COUNTDOWN_SEC = 1;
const MAX_COUNTDOWN_SEC = 60;

export interface SavedPlayerSession {
  code: string;
  token: string;
  name?: string;
}

export interface SavedRefreshAuth {
  refreshToken: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  provider?: string | null;
  avatarUrl?: string | null;
}

export function getServerUrl(): string {
  try {
    return localStorage.getItem(SERVER_URL_STORAGE) || DEFAULT_URL;
  } catch {
    return DEFAULT_URL;
  }
}

export function setServerUrl(url: string): void {
  try {
    const clean = url.trim().replace(/\/+$/, '');
    if (clean) localStorage.setItem(SERVER_URL_STORAGE, clean);
    else localStorage.removeItem(SERVER_URL_STORAGE);
  } catch {
    // ignore storage errors
  }
}

export function loadSavedPlayerSession(): SavedPlayerSession | null {
  try {
    const raw = localStorage.getItem(PLAYER_SESSION_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.code && parsed?.token) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function savePlayerSession(session: SavedPlayerSession): void {
  try {
    localStorage.setItem(PLAYER_SESSION_STORAGE, JSON.stringify(session));
  } catch {
    // ignore
  }
}

export function clearPlayerSession(): void {
  try {
    localStorage.removeItem(PLAYER_SESSION_STORAGE);
  } catch {
    // ignore
  }
}

export function loadRefreshAuth(): SavedRefreshAuth | null {
  try {
    const raw = localStorage.getItem(REFRESH_AUTH_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.refreshToken && parsed?.name) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveRefreshAuth(auth: SavedRefreshAuth): void {
  try {
    localStorage.setItem(REFRESH_AUTH_STORAGE, JSON.stringify(auth));
  } catch {
    // ignore
  }
}

export function clearRefreshAuth(): void {
  try {
    localStorage.removeItem(REFRESH_AUTH_STORAGE);
  } catch {
    // ignore
  }
}

export function loadAdminToken(): string | null {
  try {
    const raw = localStorage.getItem(ADMIN_TOKEN_STORAGE);
    return raw && raw.length > 0 ? raw : null;
  } catch {
    return null;
  }
}

export function saveAdminToken(token: string): void {
  try {
    localStorage.setItem(ADMIN_TOKEN_STORAGE, token);
  } catch {
    // ignore
  }
}

export function clearAdminToken(): void {
  try {
    localStorage.removeItem(ADMIN_TOKEN_STORAGE);
  } catch {
    // ignore
  }
}

export function saveSavedRoundsTemplate(rounds: unknown[]): void {
  try {
    localStorage.setItem(SAVED_ROUNDS_STORAGE, JSON.stringify(rounds));
  } catch {
    // ignore
  }
}

export function loadSavedRoundsTemplate<T = unknown>(): T[] | null {
  try {
    const raw = localStorage.getItem(SAVED_ROUNDS_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

export function clearSavedRoundsTemplate(): void {
  try {
    localStorage.removeItem(SAVED_ROUNDS_STORAGE);
  } catch {
    // ignore
  }
}

export function clampAdminCountdown(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_COUNTDOWN_SEC;
  return Math.min(MAX_COUNTDOWN_SEC, Math.max(MIN_COUNTDOWN_SEC, Math.round(value)));
}

/** Số giây đếm ngược Admin đã chọn gần nhất (mặc định 5s). */
export function loadAdminCountdown(): number {
  try {
    const raw = localStorage.getItem(ADMIN_COUNTDOWN_STORAGE);
    if (!raw) return DEFAULT_COUNTDOWN_SEC;
    const parsed = Number(raw);
    return clampAdminCountdown(parsed);
  } catch {
    return DEFAULT_COUNTDOWN_SEC;
  }
}

export function saveAdminCountdown(value: number): void {
  try {
    localStorage.setItem(ADMIN_COUNTDOWN_STORAGE, String(clampAdminCountdown(value)));
  } catch {
    // ignore
  }
}

class SocketClient {
  socket: Socket | null = null;
  currentUrl: string | null = null;
  clockOffsetMs = 0;
  spectateDemandWatchers = 0;

  connect(url = getServerUrl()): Socket {
    if (this.socket) {
      if (this.currentUrl === url) return this.socket;
      this.socket.disconnect();
    }
    this.currentUrl = url;
    this.spectateDemandWatchers = 0;
    const sock = io(url, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
    });
    sock.on('spectate:demand', (payload: { active?: boolean; watchers?: number }) => {
      this.spectateDemandWatchers = payload?.active
        ? Math.max(1, Number(payload.watchers) || 1)
        : 0;
    });
    sock.on('round:phase', (payload: { phase?: string }) => {
      if (payload?.phase !== 'playing') {
        this.spectateDemandWatchers = 0;
      }
    });
    sock.on('disconnect', () => {
      this.spectateDemandWatchers = 0;
    });
    this.socket = sock;
    return this.socket;
  }

  reconnectWithNewUrl(url: string): Socket {
    setServerUrl(url);
    this.spectateDemandWatchers = 0;
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    return this.connect(getServerUrl());
  }

  async syncClock(): Promise<number> {
    if (!this.socket?.connected) return this.clockOffsetMs;
    const t0 = Date.now();
    const res = await this.emitAck<{ ok: boolean; serverNow?: number }>('time:sync');
    const t1 = Date.now();
    if (res?.ok && typeof res.serverNow === 'number') {
      const rtt = t1 - t0;
      const estimatedClientMid = t0 + rtt / 2;
      this.clockOffsetMs = res.serverNow - estimatedClientMid;
    }
    return this.clockOffsetMs;
  }

  serverNow(): number {
    return Date.now() + this.clockOffsetMs;
  }

  emitAck<T = { ok: boolean; error?: string }>(event: string, payload?: unknown): Promise<T> {
    return new Promise((resolve) => {
      if (!this.socket || !this.socket.connected) {
        resolve({ ok: false, error: 'disconnected' } as T);
        return;
      }
      const timeout = setTimeout(() => {
        resolve({ ok: false, error: 'server_error' } as T);
      }, 10000);

      if (payload === undefined) {
        this.socket.emit(event, (res: T) => {
          clearTimeout(timeout);
          resolve(res);
        });
      } else {
        this.socket.emit(event, payload, (res: T) => {
          clearTimeout(timeout);
          resolve(res);
        });
      }
    });
  }
}

export const socketClient = new SocketClient();

import type { FormEvent } from 'react';
import { AlertTriangle, KeyRound, Shield } from 'lucide-react';
import type { AuthConfig } from '../../types/game';
import { GoogleSignInButton } from '../GoogleSignInButton';

interface AdminLoginProps {
  connected: boolean;
  authConfig: AuthConfig;
  error: string | null;
  secret: string;
  onSecretChange: (value: string) => void;
  loginLoading: boolean;
  onSecretLogin: (e: FormEvent) => void;
  onGoogleAdmin: (idToken: string) => void;
  onBackToPlayer: () => void;
}

export function AdminLogin({
  connected,
  authConfig,
  error,
  secret,
  onSecretChange,
  loginLoading,
  onSecretLogin,
  onGoogleAdmin,
  onBackToPlayer,
}: AdminLoginProps) {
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

        <form onSubmit={onSecretLogin} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1.5">ADMIN_SECRET</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={secret}
                onChange={(e) => onSecretChange(e.target.value)}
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
              onCredential={onGoogleAdmin}
              label="signin_with"
            />
          </div>
        )}
      </div>
    </div>
  );
}

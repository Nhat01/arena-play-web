import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowLeft, Eye, EyeOff, KeyRound, Shield, WifiOff } from 'lucide-react';
import type { AuthConfig } from '../../types/game';
import { GoogleSignInButton } from '../GoogleSignInButton';

interface AdminLoginProps {
  connected: boolean;
  resuming?: boolean;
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
  resuming = false,
  authConfig,
  error,
  secret,
  onSecretChange,
  loginLoading,
  onSecretLogin,
  onGoogleAdmin,
  onBackToPlayer,
}: AdminLoginProps) {
  const [showSecret, setShowSecret] = useState(false);

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-16 animate-pop">
      <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white tracking-tight">
                Bảng Điều Khiển Admin
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Tạo phòng thi đấu, cấu hình vòng & theo dõi trực tiếp
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToPlayer}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Về sảnh</span>
          </button>
        </div>

        {!connected && (
          <div
            role="status"
            className="rounded-xl bg-amber-500/12 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-200 flex items-center gap-2"
          >
            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Đang kết nối tới máy chủ, vui lòng chờ giây lát...</span>
          </div>
        )}

        {connected && resuming && (
          <div
            role="status"
            className="rounded-xl bg-indigo-500/15 border border-indigo-400/35 px-3.5 py-2.5 text-xs text-indigo-200 flex items-center gap-2"
          >
            <Shield className="w-4 h-4 text-indigo-300 shrink-0" />
            <span>Đang khôi phục phiên Google Admin đã lưu...</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSecretLogin} className="space-y-4">
          <div>
            <label
              htmlFor="admin-secret-input"
              className="text-xs font-semibold text-slate-300 block mb-1.5"
            >
              Mật khẩu quản trị (Admin Secret)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-secret-input"
                type={showSecret ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={secret}
                onChange={(e) => onSecretChange(e.target.value)}
                placeholder="Nhập mã bí mật Admin..."
                className="w-full pl-10 pr-11 py-3 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm text-white transition [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
              />
              <button
                type="button"
                onClick={() => setShowSecret((prev) => !prev)}
                aria-label={showSecret ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition"
              >
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!connected || loginLoading}
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loginLoading ? 'Đang xác thực...' : 'Đăng nhập bảng điều khiển'}
          </button>
        </form>

        {authConfig.google?.clientId && (
          <div className="space-y-3 pt-4 border-t border-white/8">
            <div className="text-center text-xs text-slate-400">
              Hoặc đăng nhập bằng tài khoản Google Admin
            </div>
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

import type { FormEvent } from 'react';
import { CheckCircle2, Lock, Mail, Phone, User } from 'lucide-react';
import type { AuthConfig } from '../../types/game';
import { GoogleSignInButton } from '../GoogleSignInButton';

interface LoginPanelProps {
  authConfig: AuthConfig;
  authTab: 'google' | 'quick';
  onAuthTabChange: (tab: 'google' | 'quick') => void;
  initialCode: string;
  connected: boolean;
  name: string;
  email: string;
  phone: string;
  consent: boolean;
  loggingIn: boolean;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onConsentChange: (value: boolean) => void;
  onQuickLogin: (e: FormEvent) => void;
  onGoogleLogin: (idToken: string) => void;
  onClearError: () => void;
}

/** Bước 1: chưa đăng nhập — chọn tab đăng nhập nhanh hoặc Google. */
export function LoginPanel({
  authConfig,
  authTab,
  onAuthTabChange,
  initialCode,
  connected,
  name,
  email,
  phone,
  consent,
  loggingIn,
  onNameChange,
  onEmailChange,
  onPhoneChange,
  onConsentChange,
  onQuickLogin,
  onGoogleLogin,
  onClearError,
}: LoginPanelProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Đăng nhập để tham gia thi đấu</h2>
        <p className="text-sm text-slate-400 mt-1">
          Bạn cần đăng nhập tài khoản trước khi nhập mã phòng{initialCode ? ` (${initialCode})` : ''}.
        </p>
      </div>

      {/* 2 Tab đăng nhập */}
      {(authConfig.quick || authConfig.google) && (
        <div className="grid grid-cols-2 rounded-2xl bg-slate-900/90 p-1 border border-slate-800">
          <button
            type="button"
            disabled={!authConfig.google}
            onClick={() => {
              onAuthTabChange('google');
              onClearError();
            }}
            className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-40 ${
              authTab === 'google'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Đăng nhập Google
          </button>
          <button
            type="button"
            disabled={!authConfig.quick}
            onClick={() => {
              onAuthTabChange('quick');
              onClearError();
            }}
            className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-40 ${
              authTab === 'quick'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Đăng nhập nhanh
          </button>
          
        </div>
      )}

      {authTab === 'google' && authConfig.google?.clientId ? (
        <div className="py-4 space-y-3 text-center">
          <p className="text-xs text-slate-400">Sử dụng tài khoản Google để xác thực nhanh & bảo mật.</p>
          <GoogleSignInButton clientId={authConfig.google.clientId} onCredential={onGoogleLogin} />
        </div>
      ) : authConfig.quick ? (
        <form onSubmit={onQuickLogin} className="space-y-4">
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
                  onChange={(e) => onNameChange(e.target.value)}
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
                    onChange={(e) => onEmailChange(e.target.value)}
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
                    onChange={(e) => onPhoneChange(e.target.value)}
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
              onChange={(e) => onConsentChange(e.target.checked)}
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

      {/* Khu vực mã phòng đang khóa trước khi đăng nhập */}
      <div className="rounded-2xl bg-slate-900/50 border border-slate-800/80 p-3.5 flex items-center gap-3 text-xs text-slate-500">
        <Lock className="w-4 h-4 text-slate-500 shrink-0" />
        <span>Ô nhập mã phòng 6 số sẽ mở ngay sau khi bạn đăng nhập tài khoản.</span>
      </div>
    </div>
  );
}

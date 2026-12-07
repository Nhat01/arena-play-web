import { useEffect, useState, type FormEvent } from 'react';
import type { AuthConfig } from '../../types/game';
import {
  clearRefreshAuth,
  loadRefreshAuth,
  saveRefreshAuth,
  socketClient,
} from '../../lib/socket';
import { formatServerError } from '../../lib/errors';
import { toast } from '../Toast';

interface AuthProfile {
  name: string;
  email?: string | null;
  phone?: string | null;
  provider?: string | null;
  avatarUrl?: string | null;
}

interface LoginResponse {
  ok: boolean;
  error?: string;
  refreshToken?: string;
  profile?: AuthProfile;
}

interface UseJoinAuthArgs {
  authConfig: AuthConfig;
  setError: (message: string | null) => void;
}

/** Quản lý đăng nhập nhanh / Google và phiên tài khoản đã lưu. */
export function useJoinAuth({ authConfig, setError }: UseJoinAuthArgs) {
  const [refreshAuth, setRefreshAuth] = useState(() => loadRefreshAuth());
  const [authTab, setAuthTab] = useState<'quick' | 'google'>(() =>
    authConfig.quick ? 'quick' : 'google',
  );

  // Form đăng nhập nhanh
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    if (!authConfig.quick && authConfig.google) setAuthTab('google');
    else if (authConfig.quick && !authConfig.google) setAuthTab('quick');
  }, [authConfig]);

  function applyLogin(res: LoginResponse, successMessage: string) {
    if (!res.ok || !res.refreshToken || !res.profile) {
      const msg = formatServerError(res.error);
      setError(msg);
      toast.error(msg);
      return;
    }
    const saved = { refreshToken: res.refreshToken, ...res.profile };
    saveRefreshAuth(saved);
    setRefreshAuth(saved);
    toast.success(`${successMessage} Chào ${res.profile.name}`);
  }

  async function handleQuickLogin(e: FormEvent) {
    e.preventDefault();
    if (!consent) {
      setError('Vui lòng đồng ý điều khoản thông tin để đăng nhập.');
      return;
    }
    setError(null);
    setLoggingIn(true);
    const res = await socketClient.emitAck<LoginResponse>('auth:login', {
      auth: {
        type: 'quick',
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
      },
    });
    setLoggingIn(false);
    applyLogin(res, 'Đăng nhập thành công!');
  }

  async function handleGoogleLogin(idToken: string) {
    setError(null);
    setLoggingIn(true);
    const res = await socketClient.emitAck<LoginResponse>('auth:login', {
      auth: { type: 'google', idToken },
    });
    setLoggingIn(false);
    applyLogin(res, 'Đăng nhập Google thành công!');
  }

  function logoutAuth() {
    clearRefreshAuth();
    setRefreshAuth(null);
  }

  return {
    refreshAuth,
    setRefreshAuth,
    authTab,
    setAuthTab,
    name,
    setName,
    email,
    setEmail,
    phone,
    setPhone,
    consent,
    setConsent,
    loggingIn,
    handleQuickLogin,
    handleGoogleLogin,
    logoutAuth,
  };
}

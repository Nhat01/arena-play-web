import { useState } from 'react';
import { toast } from '../Toast';
import { useJoinAuth } from './useJoinAuth';
import { useJoinRoom } from './useJoinRoom';
import type { JoinViewProps } from './types';

/** Ghép luồng đăng nhập và luồng nhập mã phòng thành một API duy nhất cho JoinView. */
export function useJoinFlow({ connected, authConfig, initialCode = '', onJoined }: JoinViewProps) {
  const [error, setError] = useState<string | null>(null);

  const auth = useJoinAuth({ authConfig, setError });
  const room = useJoinRoom({
    refreshAuth: auth.refreshAuth,
    setRefreshAuth: auth.setRefreshAuth,
    initialCode,
    connected,
    setError,
    onJoined,
  });

  function handleLogoutAccount() {
    auth.logoutAuth();
    room.resetRoomState();
    setError(null);
    toast.info('Đã đăng xuất tài khoản.');
  }

  return {
    ...auth,
    ...room,
    error,
    setError,
    handleLogoutAccount,
  };
}

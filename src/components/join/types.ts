import type { AuthConfig, PlayerRoomState } from '../../types/game';

export interface JoinViewProps {
  connected: boolean;
  authConfig: AuthConfig;
  initialCode?: string;
  onJoined: (data: {
    playerId: string;
    token: string;
    refreshToken?: string;
    profile?: {
      name: string;
      email?: string | null;
      phone?: string | null;
      provider?: string | null;
      avatarUrl?: string | null;
    };
    code: string;
    state: PlayerRoomState;
  }) => void;
}

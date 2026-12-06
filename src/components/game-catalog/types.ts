import type { GameCatalogItem } from '../../types/game';

export type GameCategoryId = 'all' | 'logic' | 'match' | 'arcade' | 'speed';

export interface GameMetaInfo {
  icon: string;
  category: Exclude<GameCategoryId, 'all'>;
  shortDesc: string;
  tags?: string[];
}

export interface PickerModalProps {
  open: boolean;
  games: GameCatalogItem[];
  currentGameId: string;
  roundNumber: number;
  onSelect: (gameId: string) => void;
  onClose: () => void;
}

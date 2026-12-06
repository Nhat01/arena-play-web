import type { PassMode, PointsMode } from '../../types/game';

export type DifficultyKey = 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';

export interface DraftRound {
  game: string;
  durationSec: number;
  quotaType: 'none' | 'keep' | 'keepPercent';
  quotaValue: number;
  passMode: PassMode;
  endWhenFull: boolean;
  pointsMode: PointsMode;
  options: Record<string, unknown>;
  paramsJson: string;
}

/** Props dùng chung cho các khối cấu hình riêng của từng trò chơi. */
export interface ConfigSectionProps {
  draft: DraftRound;
  disabled: boolean;
  updateDraft: (patch: Partial<DraftRound>) => void;
  updateOption: (key: string, value: unknown) => void;
}

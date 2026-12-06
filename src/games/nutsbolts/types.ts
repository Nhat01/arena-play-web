export interface NutsBoltsConfig {
  seed: number;
  levels: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
}

export interface NutsBoltsGameProps {
  config: NutsBoltsConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export interface HoleSpec {
  id: string;
  x: number;
  y: number;
  initialBolt?: boolean;
}

export interface BarSpec {
  id: string;
  z: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** Góc nghiêng (độ). */
  angle: number;
  colorIdx: number;
  holeIds: string[];
}

export interface Blueprint {
  name: string;
  holes: HoleSpec[];
  bars: BarSpec[];
}

export interface FallingBar {
  bar: BarSpec;
  dy: number;
  dx: number;
  vy: number;
  vx: number;
  dAngle: number;
  vAngle: number;
  opacity: number;
}

export interface PlankTheme {
  top: string;
  mid: string;
  dark: string;
  border: string;
}

export type DifficultyLevel = 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';

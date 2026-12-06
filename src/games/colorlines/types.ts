export interface ColorLinesConfig {
  seed: number;
  size: number;
  colors: number;
  minLine: number;
  targetScore?: number | null;
}

export interface ColorLinesGameProps {
  config: ColorLinesConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export type Pos = [number, number];

export interface SpawnItem {
  r: number;
  c: number;
  color: number;
}

export interface FlyingBall {
  r: number;
  c: number;
  color: number;
}

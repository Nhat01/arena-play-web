export interface SpotDiffConfig {
  seed: number;
  levels: number;
  diffsPerLevel?: number;
  maxMistakes: number;
}

export interface SpotDiffGameProps {
  config: SpotDiffConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export interface DataDiffPoint {
  name: string;
  x: number;
  y: number;
  radius: number;
}

export interface DataLevelEntry {
  image_a: string;
  image_b: string;
  width: number;
  height: number;
  differences: DataDiffPoint[];
}

export interface DataManifest {
  levels: DataLevelEntry[];
}

export interface WrongPing {
  xPct: number;
  yPct: number;
  id: string;
}

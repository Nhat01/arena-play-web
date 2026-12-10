export type OddOneOutMode = 'mixed' | 'visual' | 'stroop';

export interface OddOneOutConfig {
  seed: number;
  targetCount: number;
  mode: OddOneOutMode;
}

export interface VisualCell {
  bg: string;
  fg: string;
  symbol: string;
  isOdd: boolean;
}

export interface VisualQuestion {
  kind: 'visual';
  prompt: string;
  gridSize: number;
  cells: VisualCell[];
  oddIdx: number;
}

export interface StroopOption {
  label: string;
  hex: string;
}

export interface StroopQuestion {
  kind: 'stroop';
  prompt: string;
  wordText: string;
  inkHex: string;
  inkLabel: string;
  options: StroopOption[];
  correctIdx: number;
}

export type OddQuestion = VisualQuestion | StroopQuestion;

export interface OddOneOutGameProps {
  config: OddOneOutConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (final: { score: number }) => void;
}

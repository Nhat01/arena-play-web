export type GravityMode =
  | 'none'
  | 'down'
  | 'up'
  | 'left'
  | 'right'
  | 'center-v'
  | 'center-h'
  | 'split-h'
  | 'diag-dl'
  | 'diag-dr';

export const GRAVITY_LABELS: Record<GravityMode, string> = {
  none: 'Đứng yên (Dễ)',
  down: 'Rơi xuống dưới',
  up: 'Trôi lên trên',
  left: 'Dồn sang trái',
  right: 'Dồn sang phải',
  'center-v': 'Hút vào giữa (Dọc)',
  'center-h': 'Hút vào giữa (Ngang)',
  'split-h': 'Tách ra 2 bên',
  'diag-dl': 'Rơi xuống + Dồn trái',
  'diag-dr': 'Rơi xuống + Dồn phải',
};

export interface PikachuConfig {
  seed: number;
  rows: number;
  cols: number;
  kinds: number;
  gravity?: GravityMode;
  totalPairs: number;
}

export interface PikachuGameProps {
  config: PikachuConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export type Point = { r: number; c: number };

export interface Beam {
  id: number;
  path: Point[];
}

export interface PoppingTile {
  id: number;
  r: number;
  c: number;
  kind: number;
}

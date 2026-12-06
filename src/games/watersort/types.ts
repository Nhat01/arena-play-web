export interface WaterSortConfig {
  seed: number;
  colors: number;
  emptyTubes: number;
  tubeCapacity: number;
  totalTubes: number;
}

export interface WaterSortGameProps {
  config: WaterSortConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export type Tube = number[];

export interface PourAnim {
  fromIdx: number;
  toIdx: number;
  colorId: number;
  dx: number;
  dy: number;
  tiltDeg: number;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  active: boolean;
  nextTubes: Tube[];
}

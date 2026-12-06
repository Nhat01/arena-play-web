export type FlowVariant = 'square' | 'bridge' | 'cube';

export interface FlowFreeConfig {
  seed: number;
  levels: number;
  gridSize: number;
  difficulty?: 'easy' | 'normal' | 'medium' | 'hard' | 'extreme';
  variant?: FlowVariant;
}

export interface FlowFreeGameProps {
  config: FlowFreeConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

/**
 * Với square & bridge: [r, c]
 * Với cube (3 mặt nhìn thấy: 0 = mặt trên, 1 = mặt trái, 2 = mặt phải): [face, r, c]
 */
export type Cell = [number, number] | [number, number, number];

export interface BridgeTile {
  id: string;
  r: number;
  c: number;
  key: string;
}

export interface FlowPair {
  color: number;
  a: Cell;
  b: Cell;
}

export interface FlowPuzzle {
  size: number;
  variant: FlowVariant;
  pairs: FlowPair[];
  bridges: BridgeTile[];
  bridgeSet: Set<string>;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface CubeFaceGeom {
  face: number;
  slot: number;
  name: string;
  polygon: Point2D[];
  centers: Point2D[][];
  cellPolys: Point2D[][];
}

export interface BridgeOverSegment {
  key: string;
  color: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  complete: boolean;
}

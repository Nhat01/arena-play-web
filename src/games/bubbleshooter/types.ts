import type { SeededRng } from '../../shared/rng';

export interface BubbleShooterConfig {
  seed: number;
  colors: number;
  initialRows: number;
  targetScore?: number | null;
}

export interface BubbleShooterGameProps {
  config: BubbleShooterConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
}

export interface FallingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
}

export interface RingEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

export interface BubbleGameState {
  rng: SeededRng;
  grid: number[][];
  parity: number;
  angle: number;
  curColor: number;
  nextColor: number;
  bullet: Bullet | null;
  particles: Particle[];
  rings: RingEffect[];
  falling: FallingBubble[];
  shotsWithoutPop: number;
  recoil: number;
  score: number;
  ended: 'won' | 'lost' | null;
}

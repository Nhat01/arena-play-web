export interface TripleTileConfig {
  seed: number;
  totalTriplets: number;
  kinds: number;
  totalTiles: number;
}

export interface TripleTileGameProps {
  config: TripleTileConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export interface TileSymbol {
  id: number;
  emoji: string;
  label: string;
  tint: string;
  ring: string;
}

export interface BoardTile {
  id: number;
  kind: number;
  x: number;
  y: number;
  z: number;
}

export interface DockTile {
  id: number;
  kind: number;
}

export interface SlotCoord {
  x: number;
  y: number;
  z: number;
}

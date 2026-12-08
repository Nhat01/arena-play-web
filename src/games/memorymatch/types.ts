export interface MemoryMatchConfig {
  seed: number;
  pairs: number;
  /** (Tuỳ chọn) ép số cột, ví dụ pairs=15, cols=10 → lưới 10×3. Phải chia hết cho pairs*2. */
  cols?: number;
}

export interface MemoryMatchGameProps {
  config: MemoryMatchConfig;
  disabled: boolean;
  onScoreChange: (score: number, progress: number) => void;
  onFinish: (payload: { score: number }) => void;
}

export interface Layout {
  cols: number;
  rows: number;
  /** true nếu lưới là hình chữ nhật đầy đủ (cols × rows = tổng số thẻ) */
  full: boolean;
  /** cạnh ô vuông (px) mà lưới này cho phép trong khung hiện tại */
  cell: number;
}

export interface CardProps {
  idx: number;
  cardKind: number;
  icon: string;
  dealSeq: number;
  dealDelayMs: number;
  isOpen: boolean;
  isDone: boolean;
  isWrong: boolean;
  isFresh: boolean;
  disabled: boolean;
  onFlip: (idx: number) => void;
}

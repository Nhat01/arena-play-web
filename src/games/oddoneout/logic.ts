import { createRng } from '../../shared/rng';
import type { OddOneOutMode, OddQuestion, StroopOption, VisualCell } from './types';

export const STROOP_COLORS: StroopOption[] = [
  { label: 'Đỏ', hex: '#fb7185' },
  { label: 'Xanh dương', hex: '#38bdf8' },
  { label: 'Xanh lá', hex: '#34d399' },
  { label: 'Vàng', hex: '#facc15' },
  { label: 'Tím', hex: '#c084fc' },
  { label: 'Cam', hex: '#fb923c' },
];

const SYMBOL_PAIRS: Array<[string, string]> = [
  ['★', '✦'],
  ['◆', '◇'],
  ['▲', '▼'],
  ['●', '◉'],
  ['✿', '❀'],
  ['♣', '♠'],
  ['◐', '◑'],
  ['■', '▣'],
  ['⬟', '⬢'],
  ['✚', '✖'],
];

const COLOR_HUES = [195, 155, 260, 35, 335, 215, 115, 15];

export function generateOddQuestion(
  seed: number,
  index: number,
  mode: OddOneOutMode,
): OddQuestion {
  const rng = createRng((seed ^ ((index + 1) * 0x85ebca6b)) >>> 0);

  const pickKind: 'visual' | 'stroop' =
    mode === 'visual'
      ? 'visual'
      : mode === 'stroop'
        ? 'stroop'
        : index % 2 === 0
          ? 'visual'
          : 'stroop';

  if (pickKind === 'stroop') {
    const indices = rng.shuffle([0, 1, 2, 3, 4, 5]);
    const inkColor = STROOP_COLORS[indices[0]];
    const wordColor = STROOP_COLORS[indices[1]];
    const distractorColors = indices.slice(1, 4).map((i) => STROOP_COLORS[i]);
    const options = rng.shuffle([inkColor, ...distractorColors]);
    const correctIdx = options.findIndex((o) => o.label === inkColor.label);

    return {
      kind: 'stroop',
      prompt: 'Chọn MÀU MỰC của chữ (không đọc nghĩa từ)',
      wordText: wordColor.label.toUpperCase(),
      inkHex: inkColor.hex,
      inkLabel: inkColor.label,
      options,
      correctIdx,
    };
  }

  const gridSize = index < 6 ? 3 : index < 16 ? 4 : 5;
  const total = gridSize * gridSize;
  const oddIdx = rng.int(0, total);
  const useSymbolDiff = index % 3 === 1;

  if (useSymbolDiff) {
    const pair = rng.pick(SYMBOL_PAIRS);
    const swap = rng.next() > 0.5;
    const baseSym = swap ? pair[0] : pair[1];
    const oddSym = swap ? pair[1] : pair[0];
    const hue = rng.pick(COLOR_HUES);
    const bg = `hsl(${hue}, 42%, 24%)`;
    const fg = `hsl(${hue}, 92%, 74%)`;

    const cells: VisualCell[] = Array.from({ length: total }, (_, idx) => ({
      bg,
      fg,
      symbol: idx === oddIdx ? oddSym : baseSym,
      isOdd: idx === oddIdx,
    }));

    return {
      kind: 'visual',
      prompt: 'Chạm vào ô có biểu tượng khác biệt',
      gridSize,
      cells,
      oddIdx,
    };
  }

  // Khác biệt sắc độ/màu sắc kèm chấm nhận diện cân bằng độ tương phản
  const hue = rng.pick(COLOR_HUES);
  const baseLight = 44 + rng.int(0, 10);
  const delta = rng.next() > 0.5 ? 16 : -16;
  const oddLight = Math.max(22, Math.min(72, baseLight + delta));
  const baseBg = `hsl(${hue}, 74%, ${baseLight}%)`;
  const oddBg = `hsl(${(hue + 14) % 360}, 78%, ${oddLight}%)`;

  const cells: VisualCell[] = Array.from({ length: total }, (_, idx) => ({
    bg: idx === oddIdx ? oddBg : baseBg,
    fg: '#ffffff',
    symbol: '',
    isOdd: idx === oddIdx,
  }));

  return {
    kind: 'visual',
    prompt: 'Chạm vào ô có màu sắc khác biệt',
    gridSize,
    cells,
    oddIdx,
  };
}

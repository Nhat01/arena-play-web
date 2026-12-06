import type { SeededRng } from '../../shared/rng';
import { cellKey, cubeSnakePath, gridNeighbors, randomizePath, snakePath2D } from './pathUtils';
import type { BridgeTile, FlowPair, FlowPuzzle, FlowVariant } from './types';

export function targetPairsFor(difficulty: string | undefined, size: number, variant: FlowVariant): number {
  const base = variant === 'cube' ? size + 1 : size;
  if (difficulty === 'easy') return Math.max(3, base - 1);
  if (difficulty === 'extreme') return Math.min(8, base + 2);
  if (difficulty === 'hard') return Math.min(8, base + 1);
  return Math.min(8, base);
}

/**
 * Tạo màn chơi biến thể Bridge (Cầu vượt):
 * Mỗi ô cầu cho phép 1 đường đi ngang (trên cầu) và 1 đường đi dọc (dưới cầu) giao cắt nhau.
 *
 * Cách tạo (đảm bảo luôn giải được và KHÔNG BAO GIỜ đặt bóng lên ô cầu):
 *  1. Tạo lời giải nền từ một đường đi phủ kín lưới, cắt thành các đoạn.
 *  2. Chọn ô cầu X nằm giữa một đoạn A đi thẳng (ví dụ ngang: L - X - R).
 *  3. Tạo đoạn B hoàn toàn mới gồm đúng 3 ô: U - X - D (đi thẳng theo hướng vuông góc với A).
 *     Hai đầu U, D là bóng; ô cầu X luôn nằm GIỮA B và GIỮA A nên không bao giờ là bóng.
 *  4. U, D bị lấy khỏi các đoạn cũ (đoạn cũ bị cắt đôi nếu cần, mảnh quá ngắn bị bỏ).
 *  5. Các ô L, X, R, U, D được "bảo vệ" để cầu sau không phá cầu trước.
 */
const BRIDGE_MAX_PAIRS = 8;

function buildBridgePuzzleOnce(
  rng: SeededRng,
  size: number,
  targetPairs: number,
  wantBridges: number,
): FlowPuzzle | null {
  const basePath = randomizePath(rng, snakePath2D(size), size, 'square') as [number, number][];
  const total = basePath.length;
  const maxK = Math.min(BRIDGE_MAX_PAIRS, Math.floor(total / 3));
  // Chừa chỗ cho các đoạn cầu mới (mỗi cầu thêm 1 đoạn)
  const k = Math.max(2, Math.min(maxK, targetPairs) - wantBridges);

  const lengths = new Array<number>(k).fill(3);
  let rem = total - k * 3;
  while (rem > 0) {
    lengths[rng.int(0, k)]++;
    rem--;
  }

  let segments: [number, number][][] = [];
  let cursor = 0;
  for (let i = 0; i < k; i++) {
    segments.push(basePath.slice(cursor, cursor + lengths[i]));
    cursor += lengths[i];
  }

  const keyOf = (p: [number, number]) => `${p[0]},${p[1]}`;
  const sameP = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1];

  const bridges: BridgeTile[] = [];
  const bridgeSet = new Set<string>();
  const protectedKeys = new Set<string>();

  // Danh sách ô cầu ứng viên (chỉ ô bên trong lưới, để có đủ 4 ô lân cận), xáo trộn
  const spots: [number, number][] = [];
  for (let r = 1; r < size - 1; r++) {
    for (let c = 1; c < size - 1; c++) spots.push([r, c]);
  }
  for (let i = spots.length - 1; i > 0; i--) {
    const j = rng.int(0, i + 1);
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }

  for (const [r, c] of spots) {
    if (bridges.length >= wantBridges) break;
    if (protectedKeys.has(`${r},${c}`)) continue;

    // Không đặt hai cầu kề nhau cho giao diện thoáng
    const nearBridge = gridNeighbors(r, c, size).some(([nr, nc]) => bridgeSet.has(`${nr},${nc}`));
    if (nearBridge) continue;

    // Tìm đoạn A đi thẳng xuyên qua (r, c) (không phải đầu mút)
    let chosen: { prev: [number, number]; next: [number, number]; horiz: boolean } | null = null;
    for (const seg of segments) {
      const idx = seg.findIndex((p) => p[0] === r && p[1] === c);
      if (idx <= 0 || idx >= seg.length - 1) continue;
      const prev = seg[idx - 1];
      const next = seg[idx + 1];
      const horiz = prev[0] === r && next[0] === r;
      const vert = prev[1] === c && next[1] === c;
      if (!horiz && !vert) continue;
      chosen = { prev, next, horiz };
      break;
    }
    if (!chosen) continue;

    const U: [number, number] = chosen.horiz ? [r - 1, c] : [r, c - 1];
    const D: [number, number] = chosen.horiz ? [r + 1, c] : [r, c + 1];
    if (protectedKeys.has(keyOf(U)) || protectedKeys.has(keyOf(D))) continue;

    // Lấy U và D ra khỏi các đoạn cũ: cắt đôi đoạn, bỏ mảnh ngắn hơn 3 ô
    const rebuilt: [number, number][][] = [];
    for (const seg of segments) {
      let piece: [number, number][] = [];
      const flush = () => {
        if (piece.length >= 3) rebuilt.push(piece);
        piece = [];
      };
      for (const cell of seg) {
        if (sameP(cell, U) || sameP(cell, D)) flush();
        else piece.push(cell);
      }
      flush();
    }
    // Đoạn cầu mới: U - X - D (X ở GIỮA nên không phải bóng)
    rebuilt.push([U, [r, c], D]);

    if (rebuilt.length > BRIDGE_MAX_PAIRS) continue;

    segments = rebuilt;
    bridgeSet.add(`${r},${c}`);
    bridges.push({ id: `br-${bridges.length}`, r, c, key: `${r},${c}` });
    for (const p of [[r, c], U, D, chosen.prev, chosen.next] as [number, number][]) {
      protectedKeys.add(keyOf(p));
    }
  }

  if (bridges.length === 0 || segments.length < 2) return null;

  const pairs: FlowPair[] = segments.map((seg, i) => ({
    color: i + 1,
    a: seg[0],
    b: seg[seg.length - 1],
  }));

  // Kiểm tra an toàn cuối cùng: không có bóng nào nằm trên ô cầu
  for (const p of pairs) {
    if (bridgeSet.has(cellKey(p.a)) || bridgeSet.has(cellKey(p.b))) return null;
  }

  return { size, variant: 'bridge', pairs, bridges, bridgeSet };
}

/** Màn dự phòng cố định (luôn có cầu ở giữa, bóng không nằm trên cầu). Cần size >= 5. */
function fallbackBridgePuzzle(size: number): FlowPuzzle {
  const m = Math.floor(size / 2);
  const pairs: FlowPair[] = [
    { color: 1, a: [m, 0], b: [m, size - 1] }, // đi ngang QUA cầu
    { color: 2, a: [m - 1, m], b: [m + 1, m] }, // đi dọc QUA cầu
    { color: 3, a: [0, 0], b: [0, 2] },
    { color: 4, a: [size - 1, 0], b: [size - 1, 2] },
  ];
  const key = `${m},${m}`;
  return {
    size,
    variant: 'bridge',
    pairs,
    bridges: [{ id: 'br-0', r: m, c: m, key }],
    bridgeSet: new Set([key]),
  };
}

function generateBridgePuzzle(
  rng: SeededRng,
  size: number,
  targetPairs: number,
): FlowPuzzle {
  const wantBridges = Math.max(1, Math.min(4, Math.floor(size / 2)));
  for (let attempt = 0; attempt < 60; attempt++) {
    // Thử đủ số cầu mong muốn trước, nếu khó thì giảm dần
    const want = Math.max(1, wantBridges - Math.floor(attempt / 20));
    const built = buildBridgePuzzleOnce(rng, size, targetPairs, want);
    if (built) return built;
  }
  return fallbackBridgePuzzle(size);
}

export function generatePuzzle(
  rng: SeededRng,
  size: number,
  variant: FlowVariant,
  targetPairs: number,
): FlowPuzzle {
  if (variant === 'bridge') {
    return generateBridgePuzzle(rng, size, targetPairs);
  }

  const rawPath: [number, number][] | [number, number, number][] =
    variant === 'cube' ? cubeSnakePath(size) : snakePath2D(size);
  const path = randomizePath(rng, rawPath, size, variant);
  const total = path.length;
  const maxK = Math.min(8, Math.floor(total / 3));
  const k = Math.max(3, Math.min(maxK, targetPairs));

  const lengths = new Array<number>(k).fill(3);
  let rem = total - k * 3;
  while (rem > 0) {
    lengths[rng.int(0, k)]++;
    rem--;
  }

  const pairs: FlowPair[] = [];
  let cursor = 0;
  for (let i = 0; i < k; i++) {
    const seg = path.slice(cursor, cursor + lengths[i]);
    cursor += lengths[i];
    pairs.push({ color: i + 1, a: seg[0], b: seg[seg.length - 1] });
  }

  return {
    size,
    variant,
    pairs,
    bridges: [],
    bridgeSet: new Set<string>(),
  };
}

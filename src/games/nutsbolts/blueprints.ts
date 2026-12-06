import { PLANK_THEMES } from './themes';
import type { BarSpec, Blueprint, DifficultyLevel, HoleSpec } from './types';

/** Tạo thanh dài bo tròn 2 đầu nối qua các lỗ chỉ định (cho góc nghiêng chính xác đến từng pixel). */
function makeBar(
  id: string,
  z: number,
  colorIdx: number,
  holes: HoleSpec[],
  p1Id: string,
  p2Id: string,
  holeIds: string[],
  overhang = 32,
  h = 34,
): BarSpec {
  const a = holes.find((q) => q.id === p1Id)!;
  const b = holes.find((q) => q.id === p2Id)!;
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const span = Math.hypot(dx, dy);
  const angle = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI) * 10) / 10;
  return {
    id,
    z,
    cx,
    cy,
    w: Math.round(span + overhang * 2),
    h,
    angle,
    colorIdx,
    holeIds,
  };
}

function makeTopSpares(count: number): HoleSpec[] {
  const xs =
    count === 2
      ? [150, 250]
      : count === 3
        ? [110, 200, 290]
        : count === 4
          ? [95, 165, 235, 305]
          : [76, 138, 200, 262, 324];
  return xs.map((x, idx) => ({ id: `t${idx + 1}`, x, y: 40 }));
}

function createBlueprint(
  name: string,
  holes: HoleSpec[],
  barDefs: Array<[string, number, number, string, string, string[], number?]>,
): Blueprint {
  const bars = barDefs.map(([id, z, col, p1, p2, holeIds, overhang]) =>
    makeBar(id, z, col, holes, p1, p2, holeIds, overhang ?? 30, 34),
  );
  return { name, holes, bars };
}

export const BLUEPRINTS: Blueprint[] = [
  // BP1 (Easy): Chữ X Chéo Đơn Giản + Thanh Khóa Che Tâm
  createBlueprint(
    'Chữ X Giao Nhau',
    [
      { id: 'h0', x: 96, y: 128, initialBolt: true },
      { id: 'h1', x: 304, y: 142, initialBolt: true },
      { id: 'h2', x: 102, y: 318, initialBolt: true },
      { id: 'h3', x: 298, y: 308, initialBolt: true },
      { id: 'h4', x: 199, y: 218, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h3', ['h0', 'h4', 'h3']],
      ['b1', 2, 2, 'h0', 'h1', ['h0', 'h1']],
      ['b2', 3, 1, 'h1', 'h2', ['h1', 'h2']], // Bắt chéo lên h4 che ốc h4 bên dưới!
      ['b3', 4, 3, 'h2', 'h3', ['h2', 'h3']],
    ],
  ),

  // BP2 (Easy/Normal): Khung Sao Nghiêng 5 Thanh (b1 che h6 ở tâm!)
  createBlueprint(
    'Khung Sao Nghiêng',
    [
      { id: 'h0', x: 92, y: 150, initialBolt: true },
      { id: 'h1', x: 308, y: 136, initialBolt: true },
      { id: 'h2', x: 112, y: 325, initialBolt: true },
      { id: 'h3', x: 292, y: 312, initialBolt: true },
      { id: 'h4', x: 200, y: 143, initialBolt: true },
      { id: 'h5', x: 202, y: 318, initialBolt: true },
      { id: 'h6', x: 192, y: 231, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h3', ['h0', 'h6', 'h3']],
      ['b1', 2, 4, 'h1', 'h2', ['h1', 'h2']], // Che qua h6!
      ['b2', 3, 2, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b3', 4, 5, 'h2', 'h3', ['h2', 'h5', 'h3']],
      ['b4', 5, 1, 'h4', 'h5', ['h4', 'h5']],
    ],
  ),

  // BP3 (Normal): Giao Lộ 6 Thanh Che Lỗ
  createBlueprint(
    'Giao Lộ Chồng Chéo',
    [
      { id: 'h0', x: 92, y: 128, initialBolt: true },
      { id: 'h1', x: 308, y: 136, initialBolt: true },
      { id: 'h2', x: 98, y: 326, initialBolt: true },
      { id: 'h3', x: 302, y: 316, initialBolt: true },
      { id: 'h4', x: 200, y: 132, initialBolt: true },
      { id: 'h5', x: 197, y: 227, initialBolt: true },
      { id: 'h6', x: 200, y: 321, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b1', 1, 3, 'h2', 'h3', ['h2', 'h6', 'h3']],
      ['b2', 2, 2, 'h0', 'h3', ['h0', 'h5', 'h3']],
      ['b3', 3, 6, 'h4', 'h6', ['h4', 'h6']],
      ['b4', 4, 5, 'h1', 'h2', ['h1', 'h2']],
      ['b5', 5, 1, 'h0', 'h2', ['h0', 'h2']],
    ],
  ),

  // BP4 (Normal/Medium): Lưới Kim Cương 6 Thanh
  createBlueprint(
    'Lưới Kim Cương',
    [
      { id: 'h0', x: 200, y: 108, initialBolt: true },
      { id: 'h1', x: 86, y: 224, initialBolt: true },
      { id: 'h2', x: 314, y: 218, initialBolt: true },
      { id: 'h3', x: 196, y: 336, initialBolt: true },
      { id: 'h4', x: 143, y: 166, initialBolt: true },
      { id: 'h5', x: 257, y: 163, initialBolt: true },
      { id: 'h6', x: 200, y: 221, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h3', ['h0', 'h6', 'h3']],
      ['b1', 2, 2, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b2', 2, 4, 'h0', 'h2', ['h0', 'h5', 'h2']],
      ['b3', 3, 3, 'h1', 'h3', ['h1', 'h3']],
      ['b4', 4, 6, 'h2', 'h3', ['h2', 'h3']],
      ['b5', 5, 1, 'h1', 'h2', ['h1', 'h2']],
    ],
  ),

  // BP5 (Medium/Hard): Xoắn Ốc 7 Thanh Đan Xen
  createBlueprint(
    'Xoắn Ốc Bảy Thanh',
    [
      { id: 'h0', x: 96, y: 122, initialBolt: true },
      { id: 'h1', x: 288, y: 112, initialBolt: true },
      { id: 'h2', x: 312, y: 298, initialBolt: true },
      { id: 'h3', x: 112, y: 332, initialBolt: true },
      { id: 'h4', x: 192, y: 117, initialBolt: true },
      { id: 'h5', x: 300, y: 205, initialBolt: true },
      { id: 'h6', x: 212, y: 315, initialBolt: true },
      { id: 'h7', x: 104, y: 227, initialBolt: true },
      { id: 'h8', x: 204, y: 210, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b1', 1, 2, 'h1', 'h2', ['h1', 'h5', 'h2']],
      ['b2', 2, 3, 'h2', 'h3', ['h2', 'h6', 'h3']],
      ['b3', 2, 5, 'h3', 'h0', ['h3', 'h7', 'h0']],
      ['b4', 3, 4, 'h0', 'h2', ['h0', 'h8', 'h2']],
      ['b5', 4, 6, 'h4', 'h6', ['h4', 'h6']],
      ['b6', 5, 1, 'h1', 'h3', ['h1', 'h3']],
    ],
  ),

  // BP6 (Hard): Tháp Nghiêng 8 Thanh Chồng Chéo (tối đa 3 ốc/thanh, 2 khóa che)
  createBlueprint(
    'Tháp Nghiêng Tám Thanh',
    [
      { id: 'h0', x: 96, y: 124, initialBolt: true },
      { id: 'h1', x: 304, y: 132, initialBolt: true },
      { id: 'h2', x: 110, y: 328, initialBolt: true },
      { id: 'h3', x: 290, y: 320, initialBolt: true },
      { id: 'h4', x: 200, y: 128, initialBolt: true },
      { id: 'h5', x: 200, y: 324, initialBolt: true },
      { id: 'h6', x: 193, y: 222, initialBolt: true },
      { id: 'h7', x: 103, y: 226, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h3', ['h0', 'h6', 'h3']],
      ['b1', 2, 2, 'h1', 'h2', ['h1', 'h2']], // Che qua h6!
      ['b2', 3, 4, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b3', 3, 6, 'h2', 'h3', ['h2', 'h5', 'h3']],
      ['b4', 4, 3, 'h4', 'h5', ['h4', 'h5']], // Che h6 lần 2!
      ['b5', 5, 5, 'h0', 'h2', ['h0', 'h7', 'h2']],
      ['b6', 6, 7, 'h7', 'h5', ['h7', 'h5']],
      ['b7', 7, 1, 'h4', 'h3', ['h4', 'h3']],
    ],
  ),

  // BP7 (Hard/Extreme): Ma Trận Đan Chéo 9 Thanh 7 Tầng
  createBlueprint(
    'Ma Trận Đan Chéo',
    [
      { id: 'h0', x: 88, y: 130, initialBolt: true },
      { id: 'h1', x: 312, y: 118, initialBolt: true },
      { id: 'h2', x: 96, y: 332, initialBolt: true },
      { id: 'h3', x: 304, y: 320, initialBolt: true },
      { id: 'h4', x: 200, y: 124, initialBolt: true },
      { id: 'h5', x: 200, y: 326, initialBolt: true },
      { id: 'h6', x: 144, y: 226, initialBolt: true },
      { id: 'h7', x: 256, y: 224, initialBolt: true },
      { id: 'h8', x: 196, y: 225, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b1', 1, 2, 'h2', 'h3', ['h2', 'h5', 'h3']],
      ['b2', 2, 3, 'h0', 'h3', ['h0', 'h8', 'h3']],
      ['b3', 3, 5, 'h1', 'h2', ['h1', 'h2']],
      ['b4', 4, 4, 'h4', 'h5', ['h4', 'h5']],
      ['b5', 5, 6, 'h6', 'h7', ['h6', 'h7'], 46],
      ['b6', 6, 7, 'h0', 'h6', ['h0', 'h6'], 36],
      ['b7', 6, 3, 'h7', 'h3', ['h7', 'h3'], 36],
      ['b8', 7, 1, 'h4', 'h7', ['h4', 'h7'], 38],
    ],
  ),

  // BP8 (Extreme): Mạng Nhện Mười Thanh (2-3 ốc/thanh, 7 tầng chồng chéo)
  createBlueprint(
    'Mạng Nhện Mười Thanh',
    [
      { id: 'h0', x: 92, y: 122, initialBolt: true },
      { id: 'h1', x: 308, y: 130, initialBolt: true },
      { id: 'h2', x: 98, y: 330, initialBolt: true },
      { id: 'h3', x: 302, y: 322, initialBolt: true },
      { id: 'h4', x: 200, y: 126, initialBolt: true },
      { id: 'h5', x: 200, y: 326, initialBolt: true },
      { id: 'h6', x: 95, y: 226, initialBolt: true },
      { id: 'h7', x: 305, y: 226, initialBolt: true },
      { id: 'h8', x: 197, y: 222, initialBolt: true },
    ],
    [
      ['b0', 1, 0, 'h0', 'h1', ['h0', 'h4', 'h1']],
      ['b1', 1, 2, 'h2', 'h3', ['h2', 'h5', 'h3']],
      ['b2', 2, 4, 'h0', 'h2', ['h0', 'h6', 'h2']],
      ['b3', 2, 6, 'h1', 'h3', ['h1', 'h7', 'h3']],
      ['b4', 3, 3, 'h0', 'h3', ['h0', 'h8', 'h3']],
      ['b5', 4, 5, 'h1', 'h2', ['h1', 'h2']], // Che qua h8!
      ['b6', 5, 7, 'h4', 'h5', ['h4', 'h5']], // Che dọc qua h8!
      ['b7', 6, 0, 'h6', 'h7', ['h6', 'h7']], // Che ngang qua h8!
      ['b8', 7, 2, 'h4', 'h7', ['h4', 'h7'], 34],
      ['b9', 7, 1, 'h6', 'h5', ['h6', 'h5'], 34],
    ],
  ),
];

/** Chọn pool blueprint + số ốc dự phòng theo độ khó. */
export function poolForDifficulty(difficulty: DifficultyLevel): {
  poolIndices: number[];
  spareCount: number;
} {
  switch (difficulty) {
    case 'easy':
      return { poolIndices: [0, 1], spareCount: 4 };
    case 'normal':
      return { poolIndices: [1, 2, 3], spareCount: 4 };
    case 'medium':
      return { poolIndices: [2, 3, 4], spareCount: 3 };
    case 'hard':
      return { poolIndices: [4, 5, 6], spareCount: 3 };
    default:
      return { poolIndices: [5, 6, 7], spareCount: 3 };
  }
}

export function buildSeededBlueprint(
  bp: Blueprint,
  spareCount: number,
  flipX: boolean,
  colorShift: number,
): Blueprint {
  const spares = makeTopSpares(spareCount);
  const boardHoles = bp.holes.map((h) => ({
    ...h,
    x: flipX ? 400 - h.x : h.x,
  }));
  const bars = bp.bars.map((b) => ({
    ...b,
    cx: flipX ? 400 - b.cx : b.cx,
    angle: flipX ? -b.angle : b.angle,
    colorIdx: (b.colorIdx + colorShift) % PLANK_THEMES.length,
  }));
  return { name: bp.name, holes: [...spares, ...boardHoles], bars };
}

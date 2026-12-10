import type { Point2D, TangramPieceId, TangramPuzzle, TangramShapeKind, TangramSlot } from './types';

export const TANGRAM_VIEWBOX = 240;

const T3 = 1 / 3;

/** Đa giác cục bộ quanh trọng tâm (0, 0) cho 5 loại mảnh Tangram chuẩn từ hình vuông 100×100. */
export const SHAPE_POLYGONS: Record<TangramShapeKind, Point2D[]> = {
  // Tam giác lớn: cạnh huyền 100 ở trên, góc vuông chỉ xuống dưới (0, 100/3)
  tri_lg: [
    { x: -50, y: -50 * T3 },
    { x: 50, y: -50 * T3 },
    { x: 0, y: 100 * T3 },
  ],
  // Tam giác vừa: cạnh góc vuông 50 ở trên & phải, góc vuông tại (50/3, -100/3)? -> đặt vuông tại (50/3, 50/3)
  tri_md: [
    { x: 50 * T3, y: -100 * T3 },
    { x: 50 * T3, y: 50 * T3 },
    { x: -100 * T3, y: 50 * T3 },
  ],
  // Hình vuông cạnh 25*sqrt(2): khi xoay 45° tạo thành hình thoi đường chéo 50
  square: (() => {
    const half = (25 * Math.SQRT2) / 2;
    return [
      { x: -half, y: -half },
      { x: half, y: -half },
      { x: half, y: half },
      { x: -half, y: half },
    ];
  })(),
  // Hình bình hành: cạnh đứng 50 bên phải/trái, cạnh xiên 25*sqrt(2)
  para: [
    { x: 12.5, y: -37.5 },
    { x: 12.5, y: 12.5 },
    { x: -12.5, y: 37.5 },
    { x: -12.5, y: -12.5 },
  ],
  // Tam giác nhỏ: cạnh huyền 50 ở trên, góc vuông chỉ xuống dưới (0, 50/3)
  tri_sm: [
    { x: -25, y: -25 * T3 },
    { x: 25, y: -25 * T3 },
    { x: 0, y: 50 * T3 },
  ],
};

export const PIECE_DEFS: Array<{
  id: TangramPieceId;
  kind: TangramShapeKind;
  label: string;
  fill: string;
  stroke: string;
}> = [
  { id: 'tri_lg_1', kind: 'tri_lg', label: 'Tam giác lớn 1', fill: '#38bdf8', stroke: '#bae6fd' },
  { id: 'tri_lg_2', kind: 'tri_lg', label: 'Tam giác lớn 2', fill: '#f43f5e', stroke: '#fecdd3' },
  { id: 'tri_md', kind: 'tri_md', label: 'Tam giác vừa', fill: '#fbbf24', stroke: '#fef08a' },
  { id: 'square', kind: 'square', label: 'Hình vuông', fill: '#34d399', stroke: '#a7f3d0' },
  { id: 'para', kind: 'para', label: 'Hình bình hành', fill: '#c084fc', stroke: '#e9d5ff' },
  { id: 'tri_sm_1', kind: 'tri_sm', label: 'Tam giác nhỏ 1', fill: '#fb923c', stroke: '#fed7aa' },
  { id: 'tri_sm_2', kind: 'tri_sm', label: 'Tam giác nhỏ 2', fill: '#2dd4bf', stroke: '#99f6e4' },
];

/**
 * Tạo slot từ 3/4 đỉnh thực tế đã biết trên lưới, giúp bảo đảm 100% không sai lệch tọa độ.
 */
function slotFromVerts(
  id: TangramPieceId,
  kind: TangramShapeKind,
  pts: Point2D[],
  angle: number,
  flipped = false,
): TangramSlot {
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  return { id, kind, cx, cy, angle, flipped };
}

export const TANGRAM_PUZZLES: TangramPuzzle[] = [
  {
    id: 'house',
    name: 'Ngôi nhà mái bằng',
    slots: [
      // Mái nhà lớn
      slotFromVerts('tri_lg_1', 'tri_lg', [{ x: 70, y: 100 }, { x: 170, y: 100 }, { x: 120, y: 50 }], 180),
      // Mái phụ bên phải
      slotFromVerts('para', 'para', [{ x: 120, y: 50 }, { x: 170, y: 50 }, { x: 195, y: 75 }, { x: 145, y: 75 }], 90, false),
      // Thân giữa
      slotFromVerts('tri_lg_2', 'tri_lg', [{ x: 70, y: 100 }, { x: 170, y: 100 }, { x: 120, y: 150 }], 0),
      // Tường trái
      slotFromVerts('tri_md', 'tri_md', [{ x: 70, y: 100 }, { x: 70, y: 150 }, { x: 120, y: 150 }], 90),
      // Cửa sổ vuông
      slotFromVerts('square', 'square', [{ x: 145, y: 125 }, { x: 170, y: 150 }, { x: 145, y: 175 }, { x: 120, y: 150 }], 45),
      // Góc phải
      slotFromVerts('tri_sm_1', 'tri_sm', [{ x: 170, y: 100 }, { x: 170, y: 150 }, { x: 145, y: 125 }], 90),
      // Bậc thềm trái
      slotFromVerts('tri_sm_2', 'tri_sm', [{ x: 70, y: 150 }, { x: 120, y: 150 }, { x: 95, y: 175 }], 0),
    ],
  },
  {
    id: 'sailboat',
    name: 'Thuyền buồm',
    slots: [
      // Cờ đỉnh buồm
      slotFromVerts('square', 'square', [{ x: 120, y: 15 }, { x: 145, y: 40 }, { x: 120, y: 65 }, { x: 95, y: 40 }], 45),
      // Buồm trái
      slotFromVerts('tri_lg_1', 'tri_lg', [{ x: 120, y: 65 }, { x: 120, y: 165 }, { x: 70, y: 115 }], 90),
      // Buồm phải
      slotFromVerts('tri_lg_2', 'tri_lg', [{ x: 120, y: 65 }, { x: 120, y: 165 }, { x: 170, y: 115 }], 270),
      // Buồm phụ dưới phải
      slotFromVerts('tri_md', 'tri_md', [{ x: 170, y: 115 }, { x: 170, y: 165 }, { x: 120, y: 165 }], 0),
      // Cánh lái trái
      slotFromVerts('tri_sm_2', 'tri_sm', [{ x: 70, y: 115 }, { x: 70, y: 165 }, { x: 95, y: 140 }], 270),
      // Mũi thân thuyền trái
      slotFromVerts('tri_sm_1', 'tri_sm', [{ x: 70, y: 165 }, { x: 120, y: 165 }, { x: 95, y: 190 }], 0),
      // Thân thuyền phải
      slotFromVerts('para', 'para', [{ x: 120, y: 165 }, { x: 170, y: 165 }, { x: 145, y: 190 }, { x: 95, y: 190 }], 90, true),
    ],
  },
  {
    id: 'rocket',
    name: 'Tên lửa',
    slots: [
      // Mũi tên lửa
      slotFromVerts('tri_sm_1', 'tri_sm', [{ x: 95, y: 55 }, { x: 145, y: 55 }, { x: 120, y: 30 }], 180),
      // Khoang lái
      slotFromVerts('square', 'square', [{ x: 120, y: 55 }, { x: 145, y: 80 }, { x: 120, y: 105 }, { x: 95, y: 80 }], 45),
      // Thân trái
      slotFromVerts('tri_lg_1', 'tri_lg', [{ x: 120, y: 105 }, { x: 120, y: 205 }, { x: 70, y: 155 }], 90),
      // Thân phải
      slotFromVerts('tri_lg_2', 'tri_lg', [{ x: 120, y: 105 }, { x: 120, y: 205 }, { x: 170, y: 155 }], 270),
      // Cánh trái
      slotFromVerts('para', 'para', [{ x: 45, y: 180 }, { x: 95, y: 180 }, { x: 120, y: 205 }, { x: 70, y: 205 }], 90, false),
      // Cánh phải
      slotFromVerts('tri_md', 'tri_md', [{ x: 170, y: 155 }, { x: 170, y: 205 }, { x: 120, y: 205 }], 0),
      // Lửa đẩy giữa
      slotFromVerts('tri_sm_2', 'tri_sm', [{ x: 95, y: 230 }, { x: 145, y: 230 }, { x: 120, y: 205 }], 180),
    ],
  },
  {
    id: 'cat',
    name: 'Mèo ngồi',
    slots: [
      // Tai trái
      slotFromVerts('tri_sm_1', 'tri_sm', [{ x: 55, y: 15 }, { x: 55, y: 65 }, { x: 80, y: 40 }], 270),
      // Tai phải
      slotFromVerts('tri_sm_2', 'tri_sm', [{ x: 105, y: 15 }, { x: 105, y: 65 }, { x: 80, y: 40 }], 90),
      // Đầu
      slotFromVerts('square', 'square', [{ x: 80, y: 40 }, { x: 105, y: 65 }, { x: 80, y: 90 }, { x: 55, y: 65 }], 45),
      // Cổ & vai
      slotFromVerts('tri_md', 'tri_md', [{ x: 80, y: 90 }, { x: 130, y: 90 }, { x: 130, y: 140 }], 270),
      // Lưng trên
      slotFromVerts('tri_lg_1', 'tri_lg', [{ x: 80, y: 90 }, { x: 80, y: 190 }, { x: 130, y: 140 }], 270),
      // Thân dưới
      slotFromVerts('tri_lg_2', 'tri_lg', [{ x: 80, y: 190 }, { x: 180, y: 190 }, { x: 130, y: 140 }], 180),
      // Đuôi cong lên
      slotFromVerts('para', 'para', [{ x: 180, y: 140 }, { x: 205, y: 115 }, { x: 205, y: 165 }, { x: 180, y: 190 }], 0, false),
    ],
  },
  {
    id: 'fish',
    name: 'Con cá',
    slots: [
      // Thân trên
      slotFromVerts('tri_lg_1', 'tri_lg', [{ x: 30, y: 120 }, { x: 130, y: 120 }, { x: 80, y: 70 }], 180),
      // Thân dưới
      slotFromVerts('tri_lg_2', 'tri_lg', [{ x: 30, y: 120 }, { x: 130, y: 120 }, { x: 80, y: 170 }], 0),
      // Vây lưng
      slotFromVerts('tri_sm_1', 'tri_sm', [{ x: 80, y: 70 }, { x: 130, y: 70 }, { x: 105, y: 95 }], 0),
      // Vây bụng
      slotFromVerts('tri_sm_2', 'tri_sm', [{ x: 80, y: 170 }, { x: 130, y: 170 }, { x: 105, y: 145 }], 180),
      // Cuống đuôi
      slotFromVerts('square', 'square', [{ x: 130, y: 120 }, { x: 155, y: 95 }, { x: 180, y: 120 }, { x: 155, y: 145 }], 45),
      // Đuôi trên
      slotFromVerts('tri_md', 'tri_md', [{ x: 180, y: 120 }, { x: 180, y: 70 }, { x: 230, y: 70 }], 180),
      // Đuôi dưới
      slotFromVerts('para', 'para', [{ x: 155, y: 145 }, { x: 180, y: 120 }, { x: 180, y: 170 }, { x: 155, y: 195 }], 0, false),
    ],
  },
  {
    id: 'classic_square',
    name: 'Hình vuông cổ điển',
    slots: [
      slotFromVerts('tri_lg_1', 'tri_lg', [{ x: 70, y: 70 }, { x: 170, y: 70 }, { x: 120, y: 120 }], 0),
      slotFromVerts('tri_lg_2', 'tri_lg', [{ x: 70, y: 70 }, { x: 70, y: 170 }, { x: 120, y: 120 }], 270),
      slotFromVerts('para', 'para', [{ x: 170, y: 70 }, { x: 170, y: 120 }, { x: 145, y: 145 }, { x: 145, y: 95 }], 0, false),
      slotFromVerts('tri_sm_1', 'tri_sm', [{ x: 145, y: 95 }, { x: 145, y: 145 }, { x: 120, y: 120 }], 90),
      slotFromVerts('square', 'square', [{ x: 120, y: 120 }, { x: 145, y: 145 }, { x: 120, y: 170 }, { x: 95, y: 145 }], 45),
      slotFromVerts('tri_sm_2', 'tri_sm', [{ x: 70, y: 170 }, { x: 120, y: 170 }, { x: 95, y: 145 }], 180),
      slotFromVerts('tri_md', 'tri_md', [{ x: 170, y: 120 }, { x: 170, y: 170 }, { x: 120, y: 170 }], 0),
    ],
  },
];

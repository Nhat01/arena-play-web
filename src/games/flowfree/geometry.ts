import type { CubeFaceGeom, Point2D } from './types';

export function lerpPt(a: Point2D, b: Point2D, t: number): Point2D {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function bilerpQuad(
  p00: Point2D,
  p10: Point2D,
  p11: Point2D,
  p01: Point2D,
  u: number,
  v: number,
): Point2D {
  const top = lerpPt(p00, p10, u);
  const bot = lerpPt(p01, p11, u);
  return lerpPt(top, bot, v);
}

export const CUBE_RADIUS = 240;

/**
 * Khối lập phương nhìn từ một góc (đẳng cự đều): 3 mặt là 3 hình thoi bằng nhau
 * gặp nhau tại đỉnh O ở giữa màn hình.
 * Nút "Xoay khối" xoay 120° quanh trục qua O: mỗi mặt chuyển sang vị trí của mặt kế tiếp
 * (trên → trái → phải → trên), đồng thời xoay lưới ô của mặt đó để các cạnh chung luôn khớp.
 * Vì chỉ có 3 mặt chứa ô nên chỉ có 3 góc xoay (0, 1, 2).
 */
export function buildCubeGeometry(size: number, yawStep: number): {
  width: number;
  height: number;
  faces: CubeFaceGeom[];
} {
  const width = 640;
  const height = 560;
  const R = CUBE_RADIUS;
  const O: Point2D = { x: 320, y: 284 };
  const c30 = Math.cos(Math.PI / 6);
  const eL: Point2D = { x: -R * c30, y: -R / 2 };
  const eR: Point2D = { x: R * c30, y: -R / 2 };
  const eD: Point2D = { x: 0, y: R };
  const add = (a: Point2D, b: Point2D): Point2D => ({ x: a.x + b.x, y: a.y + b.y });

  const vL = add(O, eL);
  const vR = add(O, eR);
  const vT = add(vL, eR);
  const vB = add(O, eD);
  const vBL = add(vL, eD);
  const vBR = add(vR, eD);

  // 3 vị trí hiển thị. Góc theo thứ tự p00, p10, p11, p01 (cùng chiều kim đồng hồ);
  // `o` là chỉ số góc trùng với đỉnh O.
  const slots = [
    { name: 'Mặt trên', corners: [vL, vT, vR, O], o: 3 },
    { name: 'Mặt trái', corners: [vL, O, vB, vBL], o: 1 },
    { name: 'Mặt phải', corners: [O, vR, vBR, vB], o: 0 },
  ];
  // Chỉ số góc (trong hệ ô cục bộ của mỗi mặt) nằm sát đỉnh O của khối
  const faceCornerAtO = [3, 1, 0];

  const makeGridFace = (
    face: number,
    slot: number,
    name: string,
    p00: Point2D,
    p10: Point2D,
    p11: Point2D,
    p01: Point2D,
  ): CubeFaceGeom => {
    const centers: Point2D[][] = [];
    const cellPolys: Point2D[][] = [];
    const pad = 0.07;

    for (let r = 0; r < size; r++) {
      const rowCenters: Point2D[] = [];
      for (let c = 0; c < size; c++) {
        const u0 = (c + pad) / size;
        const u1 = (c + 1 - pad) / size;
        const v0 = (r + pad) / size;
        const v1 = (r + 1 - pad) / size;

        const q00 = bilerpQuad(p00, p10, p11, p01, u0, v0);
        const q10 = bilerpQuad(p00, p10, p11, p01, u1, v0);
        const q11 = bilerpQuad(p00, p10, p11, p01, u1, v1);
        const q01 = bilerpQuad(p00, p10, p11, p01, u0, v1);

        cellPolys.push([q00, q10, q11, q01]);
        rowCenters.push(bilerpQuad(p00, p10, p11, p01, (c + 0.5) / size, (r + 0.5) / size));
      }
      centers.push(rowCenters);
    }

    return {
      face,
      slot,
      name,
      polygon: [p00, p10, p11, p01],
      centers,
      cellPolys,
    };
  };

  const step = ((Math.floor(yawStep) % 3) + 3) % 3;
  const faces: CubeFaceGeom[] = [0, 1, 2].map((face) => {
    const slotIdx = (face + step) % 3;
    const slot = slots[slotIdx];
    // Dịch vòng các góc để góc sát O của mặt trùng với đỉnh O của vị trí hiển thị
    const k = (slot.o - faceCornerAtO[face] + 4) % 4;
    const q = slot.corners;
    return makeGridFace(
      face,
      slotIdx,
      slots[face].name,
      q[k % 4],
      q[(1 + k) % 4],
      q[(2 + k) % 4],
      q[(3 + k) % 4],
    );
  });

  return { width, height, faces };
}

export function ptsToAttr(pts: Point2D[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

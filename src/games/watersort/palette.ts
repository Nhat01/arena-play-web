export interface LiquidColorSpec {
  id: number;
  name: string;
  dark: string;
  mid: string;
  light: string;
  glow: string;
}

/**
 * Bảng 12 màu phân tách rõ ràng theo vòng màu (hue) và độ sáng (lightness) trên nền tối.
 */
export const LIQUID_PALETTE: LiquidColorSpec[] = [
  {
    id: 1,
    name: 'Đỏ Tươi',
    dark: '#991b1b',
    mid: '#ef4444',
    light: '#fca5a5',
    glow: 'rgba(239, 68, 68, 0.52)',
  },
  {
    id: 2,
    name: 'Xanh Dương',
    dark: '#1e3a8a',
    mid: '#2563eb',
    light: '#93c5fd',
    glow: 'rgba(37, 99, 235, 0.52)',
  },
  {
    id: 3,
    name: 'Vàng Chanh',
    dark: '#ca8a04',
    mid: '#fde047',
    light: '#fef9c3',
    glow: 'rgba(253, 224, 71, 0.55)',
  },
  {
    id: 4,
    name: 'Xanh Lá Đậm',
    dark: '#052e16',
    mid: '#15803d',
    light: '#4ade80',
    glow: 'rgba(21, 128, 61, 0.52)',
  },
  {
    id: 5,
    name: 'Tím Violet',
    dark: '#4c1d95',
    mid: '#8b5cf6',
    light: '#ddd6fe',
    glow: 'rgba(139, 92, 246, 0.52)',
  },
  {
    id: 6,
    name: 'Cam Rực',
    dark: '#9a3412',
    mid: '#f97316',
    light: '#fdba74',
    glow: 'rgba(249, 115, 22, 0.55)',
  },
  {
    id: 7,
    name: 'Hồng Sen',
    dark: '#9d174d',
    mid: '#ec4899',
    light: '#fbcfe8',
    glow: 'rgba(236, 72, 153, 0.52)',
  },
  {
    id: 8,
    name: 'Xanh Cyan',
    dark: '#0e7490',
    mid: '#06b6d4',
    light: '#a5f3fc',
    glow: 'rgba(6, 182, 212, 0.55)',
  },
  {
    id: 9,
    name: 'Xanh Chuối',
    dark: '#3f6212',
    mid: '#84cc16',
    light: '#d9f99d',
    glow: 'rgba(132, 204, 22, 0.52)',
  },
  {
    id: 10,
    name: 'Nâu Sô-cô-la',
    dark: '#451a03',
    mid: '#92400e',
    light: '#d97706',
    glow: 'rgba(146, 64, 14, 0.48)',
  },
  {
    id: 11,
    name: 'Trắng Ngọc',
    dark: '#cbd5e1',
    mid: '#f8fafc',
    light: '#ffffff',
    glow: 'rgba(248, 250, 252, 0.55)',
  },
  {
    id: 12,
    name: 'Xám Than',
    dark: '#0f172a',
    mid: '#475569',
    light: '#94a3b8',
    glow: 'rgba(71, 85, 105, 0.48)',
  },
];

export function getLiquidColor(colorId: number): LiquidColorSpec {
  const safeIndex = Math.abs(colorId - 1) % LIQUID_PALETTE.length;
  return LIQUID_PALETTE[safeIndex];
}

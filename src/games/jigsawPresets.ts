export interface JigsawPreset {
  id: string;
  label: string;
  url: string;
}

export const JIGSAW_PRESETS: JigsawPreset[] = [
  { id: 'aurora-peaks', label: 'Đỉnh Núi Cực Quang', url: '/puzzles/aurora-peaks.svg' },
  { id: 'neon-metropolis', label: 'Thành Phố Cyberpunk', url: '/puzzles/neon-metropolis.svg' },
  { id: 'sakura-temple', label: 'Đền Hoa Anh Đào', url: '/puzzles/sakura-temple.svg' },
  { id: 'coral-reef', label: 'Đại Dương San Hô', url: '/puzzles/coral-reef.svg' },
  { id: 'cosmic-odyssey', label: 'Hành Trình Vũ Trụ', url: '/puzzles/cosmic-odyssey.svg' },
  { id: 'tropical-island', label: 'Đảo Nhiệt Đới', url: '/puzzles/tropical-island.svg' },
];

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
  // Bộ ảnh JPG trong public/jigsaw
  {
    id: 'cat-pointing',
    label: 'Mèo Chỉ Tay',
    url: '/jigsaw/360_F_2047796492_T28Uu4PKe0Fl3A5nnTe8BAUl1f9HSiYM.jpg',
  },
  {
    id: 'dog-side-eye',
    label: 'Chó Liếc Xéo',
    url: '/jigsaw/4c099f3e21dd22600d6e23a2637acc2c.jpg',
  },
  {
    id: 'autumn-lake-wide',
    label: 'Hồ Núi Mùa Thu',
    url: '/jigsaw/autumn-mountain-lake-reflection-wallpaper-1920x1080-1.jpg',
  },
  {
    id: 'autumn-larch-lake',
    label: 'Rừng Thông Vàng Bên Hồ',
    url: '/jigsaw/autumn-mountain-lake-reflection.jpg',
  },
  { id: 'hot-air-balloons', label: 'Lễ Hội Khinh Khí Cầu', url: '/jigsaw/image.jpg' },
  { id: 'surprised-man', label: 'Biểu Cảm Kinh Ngạc', url: '/jigsaw/images.jpg' },
];

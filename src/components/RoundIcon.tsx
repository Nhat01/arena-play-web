import {
  Bomb,
  Boxes,
  Brain,
  Blocks,
  Calculator,
  CircleDot,
  Columns3,
  Droplets,
  Gamepad2,
  Grid3X3,
  MousePointerClick,
  Move,
  Palette,
  Puzzle,
  ScanSearch,
  Share2,
  Spline,
  Table,
  Waypoints,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

interface RoundIconProps {
  game: string;
  label: string;
  index: number;
}

interface GameIconEntry {
  Icon: LucideIcon;
  color: string;
}

/** Ánh xạ trực tiếp mã game của server sang biểu tượng và màu tương ứng. */
const GAME_ICONS: Record<string, GameIconEntry> = {
  bubbleshooter: { Icon: CircleDot, color: 'text-sky-300' },
  colorlines: { Icon: Palette, color: 'text-fuchsia-300' },
  columns: { Icon: Columns3, color: 'text-emerald-300' },
  connectdots: { Icon: Waypoints, color: 'text-cyan-300' },
  flowfree: { Icon: Spline, color: 'text-teal-300' },
  generic: { Icon: Gamepad2, color: 'text-slate-300' },
  jigsaw: { Icon: Puzzle, color: 'text-emerald-300' },
  mathblitz: { Icon: Calculator, color: 'text-amber-300' },
  memorymatch: { Icon: Brain, color: 'text-violet-300' },
  minesweeper: { Icon: Bomb, color: 'text-rose-300' },
  nutsbolts: { Icon: Wrench, color: 'text-orange-300' },
  pikachu: { Icon: Zap, color: 'text-yellow-300' },
  pipeconnect: { Icon: Share2, color: 'text-cyan-300' },
  sokoban: { Icon: Boxes, color: 'text-amber-300' },
  spotdiff: { Icon: ScanSearch, color: 'text-pink-300' },
  sudoku: { Icon: Table, color: 'text-indigo-300' },
  tapfast: { Icon: MousePointerClick, color: 'text-red-300' },
  tetris: { Icon: Blocks, color: 'text-violet-300' },
  tripletile: { Icon: Grid3X3, color: 'text-lime-300' },
  unblockme: { Icon: Move, color: 'text-blue-300' },
  watersort: { Icon: Droplets, color: 'text-sky-300' },
};

/** Dự phòng khi gặp game chưa có trong danh mục: dò theo tên/mô tả. */
function fallbackIcon(game: string, label: string): GameIconEntry {
  const text = `${game} ${label}`.toLowerCase();
  if (text.includes('nước') || text.includes('water')) return GAME_ICONS.watersort;
  if (text.includes('ghép') || text.includes('puzzle')) return GAME_ICONS.jigsaw;
  if (text.includes('gạch') || text.includes('xếp')) return GAME_ICONS.tetris;
  if (text.includes('màu') || text.includes('color')) return GAME_ICONS.colorlines;
  if (text.includes('điểm') || text.includes('line')) return GAME_ICONS.connectdots;
  if (text.includes('toán') || text.includes('math')) return GAME_ICONS.mathblitz;
  return GAME_ICONS.generic;
}

export function RoundIcon({ game, label }: RoundIconProps) {
  const entry = GAME_ICONS[game] ?? fallbackIcon(game, label);
  const { Icon, color } = entry;

  return (
    <div
      className="w-11 h-11 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 shadow-inner"
      aria-hidden="true"
    >
      <Icon className={`w-6 h-6 ${color}`} strokeWidth={1.9} />
    </div>
  );
}

import type { DifficultyKey } from './types';

export const DIFFICULTY_LEVELS: Array<{
  key: DifficultyKey;
  label: string;
  idleCls: string;
  activeCls: string;
}> = [
  {
    key: 'easy',
    label: 'Dễ',
    idleCls: 'hover:bg-emerald-500/20 hover:text-emerald-300 hover:border-emerald-500/40',
    activeCls: 'bg-emerald-600 text-white border-emerald-400 ring-1 ring-emerald-400/50',
  },
  {
    key: 'normal',
    label: 'Bình thường',
    idleCls: 'hover:bg-cyan-500/20 hover:text-cyan-300 hover:border-cyan-500/40',
    activeCls: 'bg-cyan-600 text-white border-cyan-400 ring-1 ring-cyan-400/50',
  },
  {
    key: 'medium',
    label: 'Trung bình',
    idleCls: 'hover:bg-indigo-500/20 hover:text-indigo-300 hover:border-indigo-500/40',
    activeCls: 'bg-indigo-600 text-white border-indigo-400 ring-1 ring-indigo-400/50',
  },
  {
    key: 'hard',
    label: 'Khó',
    idleCls: 'hover:bg-amber-500/20 hover:text-amber-300 hover:border-amber-500/40',
    activeCls: 'bg-amber-600 text-white border-amber-400 ring-1 ring-amber-400/50',
  },
  {
    key: 'extreme',
    label: 'Cực khó',
    idleCls: 'hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/40',
    activeCls: 'bg-rose-600 text-white border-rose-400 ring-1 ring-rose-400/50',
  },
];

/** Các mốc thời lượng nhanh hiển thị trên mỗi vòng. */
export const DURATION_PRESETS = [60, 90, 120, 180, 240, 300];

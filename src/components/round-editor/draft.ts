import { JIGSAW_PRESETS } from '../../games/jigsawPresets';
import { GRAVITY_LABELS, type GravityMode } from '../../games/PikachuGame';
import type { AdminRoundConfig } from '../../types/game';
import { DIFFICULTY_LEVELS } from './constants';
import type { DraftRound } from './types';

export function toDraft(r: AdminRoundConfig): DraftRound {
  const quotaType = r.keep != null ? 'keep' : r.keepPercent != null ? 'keepPercent' : 'none';
  const quotaValue = r.keep ?? r.keepPercent ?? 50;
  return {
    game: r.game,
    durationSec: r.durationSec,
    quotaType,
    quotaValue,
    passMode: r.passMode,
    endWhenFull: r.endWhenFull ?? true,
    pointsMode: r.pointsMode ?? 'rank',
    options: { ...(r.options ?? {}) },
    paramsJson: JSON.stringify(r.options?.params ?? { pairs: 12 }, null, 2),
  };
}

export function defaultOptionsFor(gameId: string): Record<string, unknown> {
  switch (gameId) {
    case 'jigsaw':
      return { rows: 5, cols: 5, image: '' };
    case 'pikachu':
      return { rows: 8, cols: 14, kinds: 20, gravity: 'none' };
    case 'tetris':
      return { targetLines: 30 };
    case 'watersort':
      return { colors: 7, emptyTubes: 2, tubeCapacity: 4 };
    case 'minesweeper':
      return { rows: 9, cols: 9, mines: 10 };
    case 'sudoku':
      return { clues: 36, maxMistakes: 3 };
    case 'sokoban':
      return { levels: 3, difficulty: 'medium' };
    case 'unblockme':
      return { levels: 4, difficulty: 'medium' };
    case 'columns':
      return { targetScore: 3000, kinds: 6, speedLevel: 2 };
    case 'connectdots':
      return { levels: 3, gridSize: 6, difficulty: 'medium' };
    case 'flowfree':
      return { levels: 3, gridSize: 6, difficulty: 'medium', variant: 'square' };
    case 'memorymatch':
      return { pairs: 14 };
    case 'colorlines':
      return { targetScore: 150, colors: 7, minLine: 5 };
    case 'tripletile':
      return { totalTriplets: 18, kinds: 10 };
    case 'nutsbolts':
      return { levels: 3, difficulty: 'medium' };
    case 'spotdiff':
      return { levels: 3, diffsPerLevel: 5, maxMistakes: 5 };
    case 'bubbleshooter':
      return { targetScore: 1500, colors: 5, initialRows: 5 };
    case 'pipeconnect':
      return { levels: 3, gridSize: 5, difficulty: 'medium' };
    case 'blockblast':
      return { targetScore: 1500, gridSize: 8 };
    case 'game2048':
      return { targetTile: 2048, gridSize: 4 };
    case 'slidingpuzzle':
      return { levels: 3, gridSize: 4 };
    case 'schulte':
      return { levels: 2, gridSize: 5 };
    case 'oddoneout':
      return { targetCount: 25, mode: 'mixed' };
    case 'chimptest':
      return { levels: 6, startCount: 4 };
    case 'tangram':
      return { levels: 3 };
    case 'mathblitz':
      return { targetCount: 25, maxNumber: 50, ops: 'basic' };
    case 'generic':
      return {
        client: 'memory-match',
        title: 'Lật hình trí nhớ',
        maxScorePerSec: 5,
        maxScore: 200,
        completeScore: 12,
      };
    default:
      return {};
  }
}

const DEFAULT_PARAMS_JSON = JSON.stringify({ pairs: 12 }, null, 2);

export function resetDraftOptions(gameId: string): Pick<DraftRound, 'options' | 'paramsJson'> {
  return {
    options: defaultOptionsFor(gameId),
    paramsJson: DEFAULT_PARAMS_JSON,
  };
}

/** Danh sách game có thể giữ nguyên chế độ "Xong sớm" khi đổi game. */
const COMPLETABLE_GAMES = new Set([
  'jigsaw',
  'pikachu',
  'watersort',
  'tetris',
  'minesweeper',
  'sudoku',
  'mathblitz',
  'sokoban',
  'unblockme',
  'columns',
  'connectdots',
  'flowfree',
  'memorymatch',
  'colorlines',
  'tripletile',
  'nutsbolts',
  'spotdiff',
  'bubbleshooter',
  'pipeconnect',
  'blockblast',
  'game2048',
  'slidingpuzzle',
  'schulte',
  'oddoneout',
  'chimptest',
  'tangram',
  'generic',
]);

export function gameCanComplete(gameId: string): boolean {
  return COMPLETABLE_GAMES.has(gameId);
}

/** Một vòng có hỗ trợ chế độ "Xong sớm" dựa trên cấu hình hiện tại hay không. */
export function supportsCompletion(d: DraftRound): boolean {
  if (d.game === 'bubbleshooter') return d.options.targetScore != null && Number(d.options.targetScore) > 0;
  if (d.game === 'colorlines') return d.options.targetScore != null && Number(d.options.targetScore) > 0;
  if (d.game === 'columns') return d.options.targetScore != null && Number(d.options.targetScore) > 0;
  if (d.game === 'blockblast') return d.options.targetScore != null && Number(d.options.targetScore) > 0;
  if (d.game === 'game2048') return d.options.targetTile != null && Number(d.options.targetTile) > 0;
  if (d.game === 'tetris') return d.options.targetLines != null && Number(d.options.targetLines) > 0;
  if (d.game === 'generic') {
    return (
      d.options.completeScore !== undefined &&
      d.options.completeScore !== null &&
      d.options.completeScore !== ''
    );
  }
  return new Set([
    'jigsaw',
    'pikachu',
    'watersort',
    'minesweeper',
    'sudoku',
    'mathblitz',
    'sokoban',
    'unblockme',
    'connectdots',
    'flowfree',
    'memorymatch',
    'tripletile',
    'nutsbolts',
    'spotdiff',
    'pipeconnect',
    'slidingpuzzle',
    'schulte',
    'oddoneout',
    'chimptest',
    'tangram',
  ]).has(d.game);
}

export function getGameConfigSummary(d: DraftRound): string {
  const o = d.options;
  switch (d.game) {
    case 'jigsaw': {
      const r = Number(o.rows ?? 5);
      const c = Number(o.cols ?? 5);
      const img = String(o.image ?? '');
      const preset = JIGSAW_PRESETS.find((p) => p.url === img);
      return `${r}×${c} (${r * c} mảnh) • ${img === '' ? 'Ảnh ngẫu nhiên' : preset?.label || 'Ảnh tùy chỉnh'}`;
    }
    case 'pikachu': {
      const r = Number(o.rows ?? 8);
      const c = Number(o.cols ?? 14);
      const g = (String(o.gravity ?? 'none') as GravityMode) || 'none';
      return `${r}×${c} • ${Number(o.kinds ?? 20)} Pokémon • ${GRAVITY_LABELS[g] ?? g}`;
    }
    case 'tetris':
      return o.targetLines != null && Number(o.targetLines) > 0
        ? `Mục tiêu ${o.targetLines} Lines`
        : 'Đua điểm vô hạn';
    case 'watersort':
      return `${Number(o.colors ?? 7)} màu • ${Number(o.emptyTubes ?? 2)} ống trống • ${Number(o.tubeCapacity ?? 4)} lớp`;
    case 'minesweeper':
      return `${Number(o.rows ?? 9)}×${Number(o.cols ?? 9)} • ${Number(o.mines ?? 10)} mìn`;
    case 'sudoku':
      return `${Number(o.clues ?? 36)} gợi ý • Tối đa ${Number(o.maxMistakes ?? 3)} lỗi`;
    case 'sokoban':
    case 'unblockme':
    case 'nutsbolts': {
      const diff = DIFFICULTY_LEVELS.find((l) => l.key === String(o.difficulty ?? 'medium'))?.label ?? 'Trung bình';
      return `${Number(o.levels ?? 3)} màn • ${diff}`;
    }
    case 'columns':
      return `${o.targetScore ? `Mục tiêu ${o.targetScore}` : 'Đua điểm'} • ${Number(o.kinds ?? 6)} ngọc • Tốc độ ${Number(o.speedLevel ?? 2)}`;
    case 'connectdots':
    case 'pipeconnect': {
      const g = Number(o.gridSize ?? 6);
      return `${Number(o.levels ?? 3)} màn • Lưới ${g}×${g}`;
    }
    case 'flowfree': {
      const v = o.variant === 'cube' ? '3D Cube' : o.variant === 'bridge' ? 'Cầu vượt' : 'Lưới vuông';
      const g = Number(o.gridSize ?? 6);
      return `${v} • ${Number(o.levels ?? 3)} màn • ${o.variant === 'cube' ? `${g}×${g}×3` : `${g}×${g}`}`;
    }
    case 'memorymatch': {
      const p = Number(o.pairs ?? 14);
      return `${p} cặp (${p * 2} thẻ)`;
    }
    case 'colorlines':
      return `${o.targetScore ? `Mục tiêu ${o.targetScore}` : 'Đua điểm'} • ${Number(o.colors ?? 7)} màu • Ăn ${Number(o.minLine ?? 5)}`;
    case 'tripletile': {
      const t = Number(o.totalTriplets ?? 18);
      return `${t} bộ 3 (${t * 3} ô) • ${Number(o.kinds ?? 10)} loại`;
    }
    case 'spotdiff':
      return `${Number(o.levels ?? 3)} tranh • ${Number(o.diffsPerLevel ?? 5)} điểm/màn • Sai ≤${Number(o.maxMistakes ?? 5)}`;
    case 'bubbleshooter':
      return `${o.targetScore ? `Mục tiêu ${o.targetScore}` : 'Đua điểm'} • ${Number(o.colors ?? 5)} màu • ${Number(o.initialRows ?? 5)} hàng`;
    case 'blockblast': {
      const g = Number(o.gridSize ?? 8);
      return `${o.targetScore ? `Mục tiêu ${o.targetScore}đ` : 'Đua điểm'} • Lưới ${g}×${g}`;
    }
    case 'game2048': {
      const g = Number(o.gridSize ?? 4);
      return `${o.targetTile ? `Chạm ô ${o.targetTile}` : 'Đua điểm'} • Bảng ${g}×${g}`;
    }
    case 'slidingpuzzle': {
      const g = Number(o.gridSize ?? 4);
      return `${Number(o.levels ?? 3)} màn • Bảng ${g}×${g}`;
    }
    case 'schulte': {
      const g = Number(o.gridSize ?? 5);
      return `${Number(o.levels ?? 2)} bảng • Lưới ${g}×${g}`;
    }
    case 'oddoneout': {
      const modeMap: Record<string, string> = {
        mixed: 'Hỗn hợp',
        visual: 'Tìm ô khác biệt',
        stroop: 'Màu mực Stroop',
      };
      return `${Number(o.targetCount ?? 25)} câu • ${modeMap[String(o.mode ?? 'mixed')] ?? 'Hỗn hợp'}`;
    }
    case 'chimptest':
      return `${Number(o.levels ?? 6)} màn • Bắt đầu ${Number(o.startCount ?? 4)} số`;
    case 'tangram':
      return `${Number(o.levels ?? 3)} mẫu đa giác 7 mảnh`;
    case 'mathblitz': {
      const opsMap: Record<string, string> = { addsub: '+ -', basic: '+ - ×', all: '+ - × ÷' };
      return `${Number(o.targetCount ?? 25)} câu • Số ≤${Number(o.maxNumber ?? 50)} • ${opsMap[String(o.ops ?? 'basic')] ?? '+ - ×'}`;
    }
    case 'tapfast':
      return `Chạm nhanh trong ${d.durationSec}s`;
    case 'generic':
      return `${String(o.title || o.client || 'Generic')}${o.completeScore ? ` • Đích ${o.completeScore}` : ''}`;
    default:
      return `${d.durationSec}s`;
  }
}

/** Chuẩn hoá draft thành payload gửi lên server khi lưu. */
export function draftToRound(d: DraftRound): AdminRoundConfig {
  const opts = { ...d.options };
  if (d.game === 'generic') {
    try {
      opts.params = JSON.parse(d.paramsJson || '{}');
    } catch {
      opts.params = {};
    }
  }
  if (d.game === 'jigsaw' && !opts.image) {
    opts.image = null;
  }
  if (d.game === 'tetris' && (!opts.targetLines || Number(opts.targetLines) <= 0)) {
    opts.targetLines = null;
  }
  if (d.game === 'columns' && (!opts.targetScore || Number(opts.targetScore) <= 0)) {
    opts.targetScore = null;
  }
  if (d.game === 'colorlines' && (!opts.targetScore || Number(opts.targetScore) <= 0)) {
    opts.targetScore = null;
  }
  if (d.game === 'bubbleshooter' && (!opts.targetScore || Number(opts.targetScore) <= 0)) {
    opts.targetScore = null;
  }
  if (d.game === 'blockblast' && (!opts.targetScore || Number(opts.targetScore) <= 0)) {
    opts.targetScore = null;
  }
  if (d.game === 'game2048' && (!opts.targetTile || Number(opts.targetTile) <= 0)) {
    opts.targetTile = null;
  }
  return {
    game: d.game,
    durationSec: Number(d.durationSec) || 120,
    keep: d.quotaType === 'keep' ? Number(d.quotaValue) || 1 : null,
    keepPercent: d.quotaType === 'keepPercent' ? Number(d.quotaValue) || 50 : null,
    passMode: d.passMode,
    endWhenFull: d.endWhenFull,
    pointsMode: d.pointsMode,
    options: opts,
  };
}

export { DEFAULT_PARAMS_JSON };

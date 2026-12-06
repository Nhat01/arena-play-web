import { createRng } from '../../shared/rng';
import type { DataLevelEntry } from './types';

/** Chọn ngẫu nhiên N cặp tranh khác nhau từ data.json, ưu tiên không trùng folder liên tiếp. */
export function pickLevelsFromManifest(
  entries: DataLevelEntry[],
  seed: number,
  count: number,
  preferredDiffs: number,
): DataLevelEntry[] {
  if (!entries.length) return [];
  const rng = createRng(seed);

  // Gom nhóm theo image_a (level1, level2, level3...)
  const groups = new Map<string, DataLevelEntry[]>();
  for (const item of entries) {
    const arr = groups.get(item.image_a) ?? [];
    arr.push(item);
    groups.set(item.image_a, arr);
  }

  const groupKeys = rng.shuffle(Array.from(groups.keys()));
  const selected: DataLevelEntry[] = [];
  const usedPairs = new Set<string>();

  // Vòng 1: mỗi folder chọn tối đa 1 biến thể để người chơi gặp các cảnh khác nhau
  for (const key of groupKeys) {
    if (selected.length >= count) break;
    const candidates = rng.shuffle([...(groups.get(key) ?? [])]);
    // Ưu tiên nhẹ biến thể có số điểm gần với preferredDiffs
    candidates.sort(
      (a, b) =>
        Math.abs(a.differences.length - preferredDiffs) -
        Math.abs(b.differences.length - preferredDiffs),
    );
    const topTie = candidates.filter(
      (c) =>
        Math.abs(c.differences.length - preferredDiffs) ===
        Math.abs(candidates[0].differences.length - preferredDiffs),
    );
    const chosen = rng.pick(topTie);
    selected.push(chosen);
    usedPairs.add(`${chosen.image_a}|${chosen.image_b}`);
  }

  // Nếu totalLevels > số folder, bổ sung thêm các biến thể modified khác chưa dùng
  if (selected.length < count) {
    const rest = rng.shuffle(
      entries.filter((e) => !usedPairs.has(`${e.image_a}|${e.image_b}`)),
    );
    for (const item of rest) {
      if (selected.length >= count) break;
      selected.push(item);
    }
  }

  // Nếu vẫn chưa đủ (cấu hình nhiều màn hơn tổng số ảnh), quay vòng có xáo trộn
  let guard = 0;
  while (selected.length < count && entries.length > 0 && guard < 50) {
    selected.push(entries[guard % entries.length]);
    guard++;
  }

  return selected;
}

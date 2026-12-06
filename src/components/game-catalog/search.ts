/** Bỏ dấu tiếng Việt để tìm kiếm nhanh không cần gõ dấu chính xác */
export function stripAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

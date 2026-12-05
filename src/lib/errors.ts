const ERROR_MAP: Record<string, string> = {
  room_not_found: 'Không tìm thấy phòng với mã này. Kiểm tra lại mã phòng!',
  room_closed: 'Phòng này đã đóng.',
  already_in_room: 'Kết nối này đang ở trong một phòng khác.',
  auth_required: 'Vui lòng đăng nhập để vào phòng.',
  invalid_name: 'Tên hiển thị không hợp lệ (1–24 ký tự).',
  name_taken: 'Tên hiển thị này đã có người dùng trong phòng. Hãy chọn tên khác!',
  invalid_email: 'Địa chỉ email không hợp lệ.',
  invalid_phone: 'Số điện thoại không hợp lệ (8–15 chữ số).',
  invalid_google_token: 'Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn.',
  invalid_refresh_token: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  google_disabled: 'Server chưa bật đăng nhập Google.',
  quick_disabled: 'Server đã tắt đăng nhập nhanh.',
  banned: 'Tài khoản của bạn đã bị cấm vào phòng này.',
  room_locked: 'Phòng đang bị khóa, không nhận thêm người chơi mới.',
  room_full: 'Phòng đã đủ số lượng người chơi tối đa.',
  game_over: 'Giải đấu trong phòng này đã kết thúc.',
  not_in_room: 'Bạn chưa tham gia phòng.',
  not_playing: 'Vòng chơi chưa bắt đầu hoặc đã kết thúc.',
  not_participating: 'Bạn đang ở chế độ khán giả trong vòng này.',
  too_late: 'Đã hết thời gian nộp bài cho vòng này.',
  already_finished: 'Bạn đã nộp bài cho vòng này rồi.',
  score_out_of_range: 'Điểm gửi lên vượt ngưỡng hợp lệ của server.',
  lines_out_of_range: 'Số dòng vượt ngưỡng hợp lệ của server.',
  wrong_credentials: 'Sai mật khẩu Admin hoặc email Google không có quyền Admin.',
  unauthorized: 'Bạn chưa đăng nhập quyền Admin.',
  no_room_selected: 'Chưa chọn phòng nào để điều khiển.',
  too_many_rooms: 'Đã đạt giới hạn số phòng mở cùng lúc trên server.',
  invalid_code: 'Mã phòng chỉ gồm 4–12 ký tự chữ hoặc số (A-Z, 0-9).',
  code_taken: 'Mã phòng này đã tồn tại.',
  bad_phase: 'Không thể thực hiện thao tác này ở trạng thái phòng hiện tại.',
  no_participants: 'Chưa có người chơi hợp lệ nào để bắt đầu vòng!',
  invalid_rounds: 'Danh sách vòng chơi không hợp lệ (1–30 vòng).',
  unknown_game: 'Plugin game không tồn tại trên server.',
  invalid_keep: 'Số lượng người đi tiếp (keep) phải là số nguyên >= 1.',
  invalid_keep_percent: 'Phần trăm đi tiếp phải từ 1 đến 100.',
  keep_conflict: 'Chỉ chọn số người (keep) HOẶC phần trăm (keepPercent), không dùng cả hai.',
  game_no_completion: 'Game này không hỗ trợ chế độ hoàn thành (completion).',
  missing_client: 'Game tùy chỉnh thiếu trường client ID.',
  invalid_complete_score: 'Điểm hoàn thành phải nhỏ hơn hoặc bằng điểm tối đa.',
  params_too_large: 'Params JSON vượt quá giới hạn 2000 ký tự.',
  no_player: 'Không tìm thấy người chơi này.',
  rate_limited: 'Bạn gửi yêu cầu quá nhanh, vui lòng chậm lại một chút.',
  server_error: 'Lỗi xử lý phía server.',
  disconnected: 'Mất kết nối tới server.',
};

export function formatServerError(code?: string): string {
  if (!code) return 'Đã có lỗi xảy ra.';
  return ERROR_MAP[code] || `Lỗi: ${code}`;
}

export function formatEndReason(reason?: string): string {
  switch (reason) {
    case 'timeup':
      return 'Hết giờ';
    case 'all_finished':
      return 'Tất cả đã nộp bài';
    case 'quota_full':
      return 'Đã đủ suất qua vòng';
    case 'admin':
      return 'Admin kết thúc vòng';
    default:
      return reason || 'Kết thúc';
  }
}

export function formatStatusLabel(status: string): string {
  switch (status) {
    case 'waiting':
      return 'Đang chờ';
    case 'playing':
      return 'Đang thi';
    case 'finished':
      return 'Đã nộp';
    case 'qualified':
      return 'Giữ suất';
    case 'disconnected':
      return 'Mất mạng';
    case 'passed':
      return 'Qua vòng';
    case 'eliminated':
      return 'Bị loại';
    case 'eliminated_earlier':
      return 'Đã bị loại';
    case 'spectating':
      return 'Khán giả';
    case 'active':
      return 'Đang thi đấu';
    default:
      return status;
  }
}

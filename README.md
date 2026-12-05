# ArenaPlay Frontend

Frontend React + TypeScript + Tailwind CSS cho hệ thống game thi đấu nhiều vòng `game-online`.

## Chạy local

1. Chạy backend tại `../game-online/server`:
```bash
cd ../game-online/server
npm install
ADMIN_SECRET=abc12345 CLIENT_ORIGIN='*' npm start
```

2. Chạy frontend:
```bash
npm install
npm run dev
```
Mở `http://localhost:5173`. (Hoặc bấm biểu tượng trạng thái kết nối ở góc trên bên phải để đổi URL server.)

## Biến môi trường

- `VITE_SERVER_URL`: URL của backend Socket.IO (mặc định `http://localhost:3000`).
- `VITE_ADMIN_PATH`: đường dẫn trang admin (mặc định `/host-portal-k9x2`).

Biến `VITE_*` được nhúng vào bundle **lúc build**, nên đổi giá trị phải build/redeploy lại.

## Deploy lên Vercel

1. Đẩy thư mục frontend lên GitHub (commit cả `package-lock.json`).
2. Vercel → **Add New → Project** → import repo.
3. Cấu hình:
   - Framework preset: **Vite**
   - Root Directory: `./` (hoặc `frontend` nếu dùng monorepo)
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Environment Variables (Production + Preview):
   - `VITE_SERVER_URL` = public URL của backend Northflank, ví dụ `https://game-server-abc.code.run` (không có `/` cuối)
   - `VITE_ADMIN_PATH` = `/host-portal-k9x2` hoặc đường dẫn riêng
5. Deploy. `vercel.json` đã có rewrite SPA (`/(.*)` → `/index.html`).
6. Sau khi có domain Vercel, thêm domain đó vào `CLIENT_ORIGIN` của backend rồi restart/redeploy backend.

Chi tiết đầy đủ (Neon, Northflank, Google OAuth, lỗi thường gặp) xem `../game-online/server/README.md` mục **Triển khai production**.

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

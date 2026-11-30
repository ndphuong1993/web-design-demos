# Atelier Order — Production Storefront & Admin Portal

Ứng dụng web giới thiệu & đặt hàng order nội địa Nhật Bản (Vite + React + TypeScript), hỗ trợ chế độ **Local Demo (`localStorage`)** mặc định và nâng cấp **Supabase (PostgreSQL + Auth + Storage)** khi điền biến môi trường.

## 1. Chạy Local Development

```bash
npm install
npm run dev
```

Mở trình duyệt tại URL Vite hiển thị (mặc định `http://localhost:5173`).

Các lệnh kiểm tra chất lượng:

```bash
npm run typecheck
npm test
npm run build
```

## 2. Kết nối Supabase (3 bước)

1. Tạo project mới trên [Supabase](https://supabase.com/), vào **SQL Editor** và chạy lần lượt:
   - [`supabase/schema.sql`](./supabase/schema.sql)
   - [`supabase/seed.sql`](./supabase/seed.sql)
2. Trong **Authentication → Users**, tạo tài khoản Admin (Email + Password) để đăng nhập `/admin`.
3. Sao chép `.env.example` thành `.env.local` và điền:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

## 3. Cập nhật Zalo & Messenger của Shop

Mở [`src/config/brand.ts`](./src/config/brand.ts) và thay thế `zaloUrl`, `messengerUrl` trong `BRAND_CONFIG.contact` (đổi `isPlaceholderContact` thành `false` khi đã gắn link thật).

## 4. Deploy lên Vercel

1. Push thư mục `Atelier_Order` lên GitHub hoặc chọn **Root Directory** là `Atelier_Order`.
2. Framework Preset: **Vite** (`npm run build`, Output Directory: `dist`). File [`vercel.json`](./vercel.json) đã cấu hình SPA rewrite cho `/admin`.
3. Thêm `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` vào **Environment Variables** trên Vercel nếu dùng Supabase.

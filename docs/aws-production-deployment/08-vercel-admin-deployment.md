# Admin Web trên Vercel

Build/test local đã chạy, xem 11. Chưa tạo project/deploy Vercel hoặc thay domain. client/vercel.json thêm SPA rewrite và security headers, không proxy AI.

Laptop WD client, không cần cloud approval:

```bash
VITE_API_BASE_URL=https://api.YOUR_HOST/api VITE_WS_URL=https://api.YOUR_HOST npm run build
npm test -- --maxWorkers=2
```

Kỳ vọng dist build, tests đạt. Verify bundle không dùng localhost khi env đã set; VITE_API_BASE_URL có /api, VITE_WS_URL chỉ origin. Các biến VITE được compile vào JavaScript; không đưa JWT signing/Firebase admin/Cloudinary secret vào Vercel env public.

Sau chủ dự án phê duyệt Vercel deployment: project root client; framework Vite, build npm ci && npm run build (hoặc install npm ci và build npm run build), output dist; chọn Node22 cho engines dev tools. Đặt hai biến VITE cho Production, review Preview domains riêng; rebuild khi đổi env.

Backend CORS_ORIGINS phải chứa exact HTTPS production admin origin. Không cho wildcard *.vercel.app chỉ để preview chạy; chỉ allow preview origin đã duyệt nếu thực sự cần, hoặc dùng staging backend riêng. OAuth callbacks nếu provider dùng web redirect cần khớp domain đã đăng ký; hiện auth Google id-token audiences phải xác minh cùng Firebase/Google console.

Verify sau deploy: SPA reload route sâu, login/logout/refresh, active ADMIN root socket và /orders, /admin-notifications, /face-reviews, upload/admin catalog. Lỗi TLS/CORS/mixed-content → dừng rollout và chỉnh env/domain đúng, không tắt bảo mật trình duyệt. Quyền publish Vercel cần người dùng phê duyệt riêng.

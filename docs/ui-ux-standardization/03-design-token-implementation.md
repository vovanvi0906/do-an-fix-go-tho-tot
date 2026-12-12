# Design token implementation

Source of truth: `.agents/skills/vibe-ui/DESIGN-SYSTEM.md`.

| Adapter | Implementation | Ownership / result |
|---|---|---|
| Customer | `customer-app/src/theme/tokens.js`, `palettes.js` | Có sẵn thay đổi trước phiên; giữ nguyên runtime |
| Worker | `worker-app/src/theme/tokens.js`, `palettes.js` | Có sẵn thay đổi trước phiên; giữ nguyên runtime |
| Admin | `client/src/styles/design-tokens.css`, `base.css` | Có sẵn thay đổi trước phiên; giữ nguyên runtime |
| Native TypeScript | `*/src/theme/tokens.d.ts` | Bổ sung kiểu cho color, spacing, radius, motion, icons, breakpoints, elevation, component size, typography; tránh suy luận sai fontWeight/literal size |

23 semantic colors light và dark giống nhau giữa hai app; 23 giá trị light khớp CSS Web. Customer button/input 52dp, Worker 56dp; touch target token 48dp. Các screen legacy vẫn có giá trị hardcode: chưa thể tuyên bố toàn bộ đã dùng token.

Migrations: `evidence/token-migration-20261210.json`, `route-token-migration-20261210.json`, `web-token-migration-20261210.json`. Các batch đầu thay 1.353 + 1.812 giá trị trình bày mobile và 476 chuỗi utility web; các chỉnh sửa có chủ đích tiếp theo nằm trong change manifest.

Font: Inter trong dependency có SIL Open Font License 1.1; `fc-query` xác nhận 105 glyph tiếng Việt/₫ ở 400/500/600/700. Mobile token dùng system fallback; screen đang chỉ định Inter vẫn giữ asset hiện có. Không thêm font/dependency. Browser Admin dùng chuỗi `Inter, system-ui, ...`; không khẳng định Inter là font thực tế nếu trình duyệt chọn fallback.

Contrast: xem `evidence/design-contract-check.json`. Cặp `danger/dangerBg` của đặc tả light chỉ đạt 4,41:1. Giữ giá trị chuẩn; các alert login mới và badge đơn tranh chấp dùng text cơ bản trên dangerBg, kèm nhãn/border cảnh báo. Không tuyên bố đạt WCAG cho toàn ứng dụng. Dark preference hiện có được bảo toàn, còn nhiều pairing legacy chưa kiểm tra.

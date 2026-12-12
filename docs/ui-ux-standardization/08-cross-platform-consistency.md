# Cross-platform consistency

| Contract | Evidence / result | Remaining |
|---|---|---|
| Colors | 23 light + 23 dark native tokens giống nhau; light tokens khớp CSS | Dark web legacy pairings chưa đầy đủ |
| Typography | Inter 105 Vietnamese/₫ glyphs, four weights; typed native TextStyle | Legacy fontFamily/weights chưa migrate hết; actual devices pending |
| Spacing/radius/control size | Existing token adapters consumed across 142 mobile modules and 47 web modules | Một số dimension/media values giữ nguyên; không coi số raw nào cũng là design error |
| Order status | 18 backend enum/alias values có cùng display label/tone ở ba adapters | State mutation vẫn do backend; unknown disables no new actions; no settlement inferred |
| Price | Customer finalPrice dùng `??`; Web formatter hiển thị `—` khi thiếu và giữ 0 | Một số legacy feature vẫn tự format hoặc fallback amount |
| Feedback | Customer order loading error persistent; login error không mất khi toast đóng | Toast/modal/primitive protected files cần tích hợp tiếp |
| Icons | Existing equivalent families retained; không thêm thư viện | Một số màn hình legacy trộn icon families/emoji còn TODO |
| Calendar/time | Existing vi-VN formatting giữ nguyên | Chưa áp timezone explicit cho mọi báo cáo; không sửa date/API filtering logic |

Chạy `node scripts/ui-ux/verify-design-contract.cjs`. Báo cáo ghi cả pairing không đạt thay vì che lỗi; token equality/status mapping pass không đồng nghĩa đạt accessibility toàn hệ thống.

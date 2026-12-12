# Worker App progress

24 Expo route entries đã kiểm kê. Face verification route, notification route, tab/root layouts và workbench foundation có thay đổi từ trước: giữ nguyên các file được bảo vệ.

| ID | Scope | Initial issue → solution | Acceptance criteria | Status / evidence |
|---|---|---|---|---|
| W-01 | Auth input / approval / partner login | Chữ nhỏ, input/CTA không đồng nhất → token; approval dùng shared Input/Button; partner input 56dp | Validation, role redirect, mutation lock giữ nguyên | Login tests; native NOT_VERIFIED |
| W-02 | Job detail / timer / BEFORE-AFTER components | Label không đồng bộ, button/text nhỏ → mapper và token | Không đổi stage mutation, face readiness, evidence upload, timer start/end | 26 order-state / finish tests pass |
| W-03 | Wallet and bank UI | Màu xanh lá trang trí, số tiền/metadata khó đọc → semantic surface, tabular amount, 14sp caption | Ledger/API/actions/policy giữ nguyên; available/pending riêng | Existing 7 baseline failures remain; native NOT_VERIFIED |
| W-04 | Services / support | Search duplication; tiny controls; approved badge dùng màu brand | Shared search 56dp, clear48; semantic success; token typography | Source + existing suites; native NOT_VERIFIED |
| W-05 | Face/notifications/layout protected modules | File đang có thay đổi của phiên khác | Không ghi đè; phối hợp tích hợp sau | BLOCKED |
| W-06 | Copied legacy Customer source | Typed routes trỏ `/(user)` không tồn tại trong Worker | Không thêm route giả hoặc bỏ qua type errors | 10 pre-existing TS diagnostics; TODO remediation separately |

UI chưa thay đổi cơ chế nhận việc/GPS/Face ID/offer expiry/commission/wallet ledger. Không cộng tiền cục bộ, không tạo thu nhập hoặc timer giả. Current workbench primitives là công việc có sẵn từ trước phiên; không nhận là thay đổi mới của đợt này.

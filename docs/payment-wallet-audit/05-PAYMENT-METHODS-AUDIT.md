# 05. PAYMENT METHODS AUDIT (PHASE 04)

Tài liệu kiểm tra mọi phương thức thanh toán xuất hiện trong Prisma schema, backend, biến môi trường (`.env`) và giao diện 3 ứng dụng.

---

## 1. Ma trận kiểm chứng các phương thức thanh toán

| Phương thức | Khai báo trong Code / Schema | Customer App | Backend Support | Gateway Integration | Merchant Config (`.env`) | Webhook / Signature / Refund / Reconciliation | Phân loại thực tế |
|---|---|---|---|---|---|---|---|
| **`CASH`** | `DirectPaymentDto`, `wallet.domain.js:121-158`, `DirectPaymentCard.jsx:50` | Mặc định ngầm ở `acceptCompletion` & hiện trong `DirectPaymentCard` (nhưng unreachable) | Hỗ trợ qua `acceptCompletion` & `POST /orders/:id/pay` | Không cần (tiền mặt trao tay) | Không | Ghi nhận thủ công qua thao tác khách bấm nghiệm thu; không refund; trừ 15% ví thợ | **Thanh toán thủ công / Offline (`IMPLEMENTED` cho cash + prepaid commission)** |
| **`BANK_TRANSFER` (Khách → Thợ)** | `DirectPaymentDto`, `wallet.domain.js:121-158`, `DirectPaymentCard.jsx:50` | Hiện trên `DirectPaymentCard` (unreachable) | Hỗ trợ qua `POST /orders/:id/pay` (`method: 'BANK_TRANSFER'`) | **Không** (không sinh QR, không đọc STK thợ, không check sao kê) | Không | **Không webhook, không mã giao dịch ngoài (`transactionCode = null`)**. Xử lý y hệt `CASH` | **Thanh toán thủ công (`PARTIALLY_IMPLEMENTED` — không reachable từ UI chính)** |
| **`BANK_TRANSFER` / VietQR (Thợ → FixGo nạp ví)** | `WorkerWalletService.createRequest('DEPOSIT')`, `WalletPendingQrBox.jsx` | Không áp dụng (chỉ dành cho Worker App) | Hỗ trợ tạo yêu cầu + QR `img.vietqr.io` (`FG...`) | Sinh ảnh URL VietQR chuẩn tĩnh (`PlatformBankAccount`), **không** dùng API đối soát | Có tài khoản nhận MB Bank `****7077` trong `platform_bank_accounts` | **Không webhook.** Admin tự kiểm tra app ngân hàng ngoài và bấm duyệt tay (`review`) | **Chuyển khoản thủ công bán tự động (QR tĩnh + duyệt tay)** |
| **`VNPAY`** | `schema.prisma:101` (`@default("VNPAY")`), `payments/dto/create-payment.dto.js`, `PaymentClient` | **Không hiển thị** | `PaymentsModule` **không mount** vào `AppModule` | `PaymentClient` trả URL giả `example.com` (`payment.client.js:11-29`) | **Không có bất kỳ key `VNPAY_*` nào trong `.env` / `.env.example`** | Webhook mock `webhook/mock-success` không check chữ ký (`isValid: true`) | `MOCK_ONLY` / `UNUSED` |
| **`MOMO` / `ZALOPAY` / `PAYOS`** | Chỉ thấy chữ `"MoMo"` giả lập ở `customer-app/app/(user)/profile/wallet.jsx:78` | Hiện danh sách liên kết MoMo giả trong profile | **Không có** | Không | Không | Không | `UI_ONLY` / `MOCK_ONLY` (MoMo); `MISSING` (ZaloPay, PayOS) |
| **Customer Internal Wallet (`wallet.jsx` / `wallets`)** | Bảng `wallets` (`schema.prisma:430`), `profile/wallet.jsx` | Hiển thị số dư giả `850.000 đ` + modal nạp/rút cục bộ | `CustomerHomeService` tạo bảng `wallets` `1.000.000 đ` nhưng không dùng trừ tiền đơn | Không | Không | Không thể thanh toán đơn hàng | `MOCK_ONLY` (UI) + `UNUSED` (DB table `wallets`) |

---

## 2. Kết luận kiểm chứng `.env` và cấu hình cổng thanh toán

Qua kiểm tra an toàn danh sách biến môi trường tại `server/.env` (chỉ đọc tên biến `[SET]/[EMPTY]`):
- **Không tồn tại** bất kỳ biến cấu hình cổng thanh toán hay ngân hàng tự động nào (`VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `MOMO_*`, `ZALOPAY_*`, `PAYOS_*`, `SEPAY_*`, `VIETQR_CLIENT_*`).
- `PaymentsModule` (`server/src/modules/payments/*`) sử dụng mô hình dữ liệu cũ không biên dịch/không chạy được với schema Prisma hiện tại (`workerProfile.walletBalance`, `walletTransaction.type = 'CREDIT'`, `order.commissionPct`).
- Do đó, ở thời điểm hiện tại FixGo **chỉ có 02 phương thức thu tiền đơn hàng theo cơ chế ngoại tuyến (`CASH`, `BANK_TRANSFER` tự thỏa thuận giữa khách và thợ)** và **01 kênh nạp tiền ký quỹ bằng chuyển khoản VietQR thủ công duyệt tay** cho thợ.

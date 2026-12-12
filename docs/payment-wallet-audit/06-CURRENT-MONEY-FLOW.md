# 06. CURRENT MONEY FLOW AUDIT (PHASE 05)

Tài liệu phân tích rạch ròi giữa **A. Real Money Movement (Dịch chuyển tiền thật)** và **B. Internal Accounting Movement (Ghi nhận kế toán/số dư trong Database)** cho từng phương thức hiện tồn tại ở FixGo.

---

## 1. Nguyên tắc phân biệt Tiền thật vs Kế toán nội bộ

- **Real Money Movement:** Tiền thực tế thay đổi chủ sở hữu giữa tài khoản ngân hàng / ví điện tử / tiền mặt của Khách hàng, Thợ, Cổng thanh toán và Tài khoản ngân hàng của FixGo (`PlatformBankAccount` MB Bank `****7077`).
- **Internal Accounting Movement:** Chỉ là thay đổi cột `balance` / `status` / dòng lịch sử trong PostgreSQL (`worker_wallets`, `wallet_transactions`, `payments`, `commission_records`, `worker_wallet_requests`). **Cập nhật DB không tạo ra giao dịch chuyển tiền thật.**

---

## 2. Phân tích từng dòng tiền thực tế (AS-IS)

### 2.1 Thanh toán tiền mặt (`CASH`) & Chuyển khoản trực tiếp cho thợ (`BANK_TRANSFER`)

Đây là **hai giá trị duy nhất** đang hoạt động ở `DirectPaymentDto` và `settleDirectPayment()` (`server/src/modules/worker-wallet/wallet.domain.js:121-158`):

1. **Tiền thật khách trả đi đâu?** Khách trả **100% giá trị đơn hàng** trực tiếp cho Thợ ngoài đời thực (tiền mặt hoặc tự chuyển khoản vào tài khoản cá nhân của Thợ). Tiền khách trả **không** đi qua FixGo.
2. **Ai xác nhận đã nhận tiền?** Phía Khách hàng bấm nghiệm thu (`POST /orders/:id/accept-completion` tự ấn định `CASH`, hoặc `POST /orders/:id/pay`). **Không** có bước Thợ xác nhận đã nhận tiền riêng và **không** có chứng từ giao dịch ngân hàng (`transactionCode = null`).
3. **FixGo thu hoa hồng bằng cách nào?** FixGo **thu trước** bằng cách yêu cầu Thợ nạp tiền (`DEPOSIT`) vào `PlatformBankAccount` của FixGo (`Ngân hàng TMCP Quân đội ****7077`) để có số dư `WorkerWallet`. Khi đơn hoàn tất (`COMPLETED`), hệ thống ghi nhận bút toán `COMMISSION` trừ `-fee` (15%) khỏi `WorkerWallet.balance` (`wallet.domain.js:132-145`).
4. **Ví thợ không đủ hoa hồng hoặc dưới mức tối thiểu thì sao?**
   - Khi tìm thợ / nhận đơn: `matchNearbyWorkers` (`orders.service.js:447`, `orders.repository.js:161,185`) và `assertWalletCanAccept` (`wallet.domain.js:108-120`) chặn nếu `wallet.balance <= minimumBalance` hoặc `wallet.balance < fee`.
   - Tại thời điểm hoàn tất đơn: `postLedger` (`wallet.domain.js:61-65`) chặn số dư âm (`after >= 0`). Nếu vì lý do bất kỳ số dư nhỏ hơn `fee`, giao dịch DB **rollback** với lỗi `INSUFFICIENT_WALLET_BALANCE` và chặn không cho đơn sang `COMPLETED`.
   - Sau khi trừ `COMMISSION`, nếu `after <= minimumBalance`, hệ thống tự chuyển `workerProfile.isOnline = false` (`wallet.domain.js:69-73`) để thợ không thể nhận đơn mới cho tới khi nạp thêm.
5. **Có nguy cơ vừa cầm tiền mặt vừa được cộng số dư rút không?** **KHÔNG** đối với `settleDirectPayment()`. Hàm này chỉ trừ `-fee` (`COMMISSION`), không bao giờ cộng `+net` (`PAYOUT`) vào `WorkerWallet`. Truy vấn DB Check 18 (`steps/235/output.txt:140-144`) xác nhận `cash_positive_payout_cnt = 0`.
6. **Phân biệt tiền ngoài hệ thống và tiền nền tảng giữ:** `WorkerWallet` chỉ phản ánh tiền Thợ **đã nạp ký quỹ vào FixGo** (trừ phí hoa hồng đã khấu trừ). Tiền thu từ khách không xuất hiện trong số dư rút của ví. (Ngoại lệ lệch dữ liệu seed `500.000 đ` sẽ phân tích ở Báo cáo 07 & 10).

### 2.2 Thanh toán online qua cổng thanh toán (VNPay / MoMo / PayOS / ZaloPay)

| Chặng trong chuỗi chuẩn | Hiện trạng AS-IS | Dẫn chứng |
|---|---|---|
| Khách hàng → Cổng thanh toán → Tài khoản FixGo | **CHƯA CÓ (`MISSING` / `MOCK_ONLY`)** | `PaymentClient` trả URL giả `example.com`; `.env` không có gateway config |
| Webhook xác minh chữ ký → Ghi nhận `Payment(PAID)` | **CHƯA CÓ** | `PaymentsModule` chưa import ở `app.module.js:24-47`; `mock-success` không check signature |
| Ghi nhận `+net` thu nhập thợ vào ví khả dụng (`PAYOUT`) | **CHƯA CÓ** trong luồng chạy thật | Chỉ tồn tại code chết lỗi schema ở `payments.repository.js:43-57` |
| Đối soát & Settlement / Payout sang ngân hàng Thợ | **CHƯA CÓ** | `BankEarningsService` trả `payoutSupported: false` |

### 2.3 Nạp tiền ví thợ (`DEPOSIT` - Chuyển khoản trực tiếp cho FixGo)

- **Tiền thật:** Thợ chuyển khoản từ tài khoản cá nhân sang `PlatformBankAccount` (MB Bank `****7077`) kèm nội dung `FG<UUID prefix>` (`WalletPendingQrBox.jsx`).
- **Xác minh:** **Thủ công 100%**. Không có bank webhook hay đối soát sao kê tự động. Admin kiểm tra app ngân hàng rồi bấm `APPROVED` (`worker-wallet.service.js:508-597`), cộng `+amount` trong DB.
- **Lỗ hổng:** Không bắt buộc nhập `bankTransferRef` trên UI (`PaymentsWalletPage.jsx:83-86`) và DTO cho phép `@IsOptional()` (`wallet.dto.js:51-56`). DB thực tế đã có lệnh `DEPOSIT` `APPROVED` với `bankTransferRef = NULL`.

---

## 3. Sơ đồ dòng tiền AS-IS (Mermaid)

### 3.1 Dòng tiền Hiện hành (Cash / Offline Transfer + Pre-funded Operating Wallet)

```mermaid
flowchart LR
  C["Khach hang"] -->|"1. TIEN THAT 100%: Tien mat hoac CK ngoai app"| W["Tho"]
  W -->|"2. TIEN THAT: Chuyen khoan nap ky quy (VietQR tinh FG...)"| PBA["Tai khoan ngan hang FixGo (MB ****7077)"]
  PBA -.->|"3. KHONG WEBHOOK: Admin doi chieu thu cong & bam Approved"| WW["DB: worker_wallets.balance (+DEPOSIT)"]
  C -->|"4. Bam Xac nhan nghiem thu (acceptCompletion)"| API["OrdersController / OrderWorkflowService"]
  API -->|"5. CHI GHI NHAN DB: Tru 15% hoa hong (-fee)"| WW
  API -->|"6. CHI GHI NHAN DB: Payment(PAID), CommissionRecord"| DB[("PostgreSQL")]
  W -->|"7. Yeu cau rut phan du tren nguong toi thieu (WITHDRAW)"| WW
  WW -.->|"8. KHONG PAYOUT API: Admin tu chuyen khoan tay ngoai ngan hang"| WB["Tai khoan ngan hang Tho"]
```

### 3.2 Dòng tiền Thanh toán Online (AS-IS vs Dead Code)

```mermaid
flowchart LR
  C["Khach hang"] -.->|"CHUA CO UI / KHONG CO GATEWAY"| GW["Payment Gateway (VNPay/MoMo/PayOS) - MISSING"]
  GW -.->|"Dead mock: payment-gateway.example.com"| PC["PaymentClient & PaymentsModule (UNUSED)"]
  PC -.->|"Code cu bi loi schema (khong import trong AppModule)"| DB[("PostgreSQL")]
```

> **Chú thích:** Đường nét liền (`-->`) biểu diễn luồng có thực thi trong code/thực tế; đường nét đứt (`-.->`) biểu diễn bước thủ công không tự động hoặc thành phần bị vô hiệu hóa / chưa triển khai.

# HANDOVER — PHIÊN TRIỂN KHAI KẾ TIẾP

Tài liệu bàn giao ngắn gọn để phiên kỹ thuật tiếp theo có thể bắt tay vào xử lý **ngay lập tức** theo lộ trình `18-IMPLEMENTATION-ROADMAP.md` & `19-TASK-CHECKLIST.md`.

---

## 1. Bối cảnh Repository tại thời điểm kết thúc Audit

- **Nhánh hiện tại:** `feat/object-detection-pipeline`.
- **Thay đổi có sẵn trước audit (KHÔNG ĐƯỢC CHẠM / KHÔNG REVERT):**
  Các file liên quan FaceID Review (`client/src/features/workers/*`, `server/src/modules/workers/face/*`, `server/src/modules/workers/dto/face-management.dto.js`, `worker-app/__tests__/faceSupervisedFlow.test.js`, `worker-app/app/(worker)/verification/face.jsx`, `worker-app/src/features/face-verification/hooks/useFaceVerification.js`, `docs/faceid-improvement/REMOTE-IDENTITY-REVIEW.md`).
- **Tài liệu mới tạo duy nhất từ phiên audit này:** thư mục `docs/payment-wallet-audit/` (23 files). Không có bất kỳ chỉnh sửa nào ở mã nguồn hay DB dự án.

---

## 2. Những điểm "cần biết ngay" trước khi viết code

1. **Có 2 thế hệ màn hình & 2 bảng ví song song:**
   - **Ví hoạt động:** `worker_wallets` + `wallet_transactions` + `worker_wallet_requests` (`WorkerWalletModule`, `wallet.domain.js`).
   - **Ví cũ chết:** `wallets` (vẫn bị `CustomerHomeService` & `AdminService.deleteUser` gọi nhầm).
   - **Payment cũ chết:** `PaymentsModule` (`server/src/modules/payments/*`) & `PaymentClient` KHÔNG được import trong `AppModule` và lỗi schema nặng — nên xóa sạch hoặc viết mới hoàn toàn thay vì vá.
2. **Trạng thái DB thực tế (`ondemand_db`):**
   - `workerMinimumBalance` đang là `1 đ` (thay vì `500000 đ`).
   - Toàn bộ `6/6` ví `worker_wallets` đang lệch `+500.000 đ` so với `wallet_transactions` do `seed.ts:974-981` gán balance thẳng không ghi giao dịch mở ví (`FIN-01`).
   - Hiện có `1` lệnh nạp `DEPOSIT` (`FG7AB0E4C7AB`) được `APPROVED` với `bankTransferRef = NULL`.
3. **Cách chạy test an toàn trên Disposable DB:**
   - Backend đã có sẵn script `npm run test:wallet:disposable` (`server/scripts/test-worker-wallet-disposable.cjs`) nhắm tới DB `/fixgo_wallet_disposable` (lưu ý script dùng `git show HEAD:server/prisma/schema.prisma`, nên nếu bạn sửa schema chưa commit thì cần đọc lại script trước khi chạy!).
4. **Ràng buộc kích thước file của dự án:**
   - Tuân thủ `.agents/rules/sizefile.md` (Component `<= 150` dòng, Hook `<= 100` dòng, Service `<= 120` dòng, Helper `<= 100` dòng, Hàm `<= 40` dòng).

---

## 3. Khuyến nghị thứ tự triển khai phiên đầu tiên

Bắt đầu từ **Giai đoạn 1 → Giai đoạn 3** (`FIN-01` đến `FIN-08`) để sửa ngay toàn bộ lỗi `P0`/`P1` trên luồng đang chạy (`seed` opening ledger, bắt buộc `bankTransferRef`, tách `AWAITING_ACCEPTANCE -> AWAITING_PAYMENT -> COMPLETED`, mở khóa `DirectPaymentCard` + `adjustPrice`, dọn `profile/wallet.jsx` mock & sửa Analytics GMV vs Revenue `FIN-14`), rồi mới tích hợp cổng thanh toán online sandbox (**Giai đoạn 4 — `FIN-09`, `FIN-10`**).

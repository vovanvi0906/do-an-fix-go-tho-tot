# Internal feedback log — opt-in, metadata only

Không có telemetry tự động mới trong app. Không có ảnh khách hàng hoặc ca điện thoại thật được ghi trong phiên này. Người kiểm thử phải biết dữ liệu nào được lưu và đồng ý trước khi đặt consent=true. Từ chối vẫn dùng app bình thường.

Cơ chế đã chuẩn bị: `scripts/record-ai-feedback.cjs` nhận một JSON do người kiểm thử tạo thủ công, kiểm tra schema/consent rồi append vào `feedback/internal-results.jsonl` trong thư mục này. File chỉ chứa metadata UUID; không có userId, thiết bị, số điện thoại, địa chỉ, ghi chú tự do, imageURL hoặc nội dung ảnh. Trường ngoài allowlist bị từ chối. Thời gian được ghi lúc chạy; không tự suy ra consent từ việc chụp ảnh hoặc dùng tính năng AI.

Tạo file riêng ngoài artifact nghiên cứu cũ, điền theo ca thực tế:

```json
{
  "consent": true,
  "scope": "INTERNAL_NO_IMAGES",
  "testCaseId": "AI-YOLO-01",
  "actualTargetId": "3d946ff9-d116-4d07-9f38-c175669f74ed",
  "pipelineVersion": "fixgo-mc10-v2-experimental",
  "top1TargetId": null,
  "top3TargetIds": [],
  "recognitionStatus": "UNKNOWN",
  "userDecision": "MANUAL",
  "selectedTargetId": "3d946ff9-d116-4d07-9f38-c175669f74ed",
  "returnedServiceIds": [],
  "latencyMs": 0,
  "errorCategory": "MISSED_TARGET"
}
```

Đây là **template**, không phải kết quả đo. Thay latency, status, thứ tự UUID, serviceIds và quyết định bằng kết quả thật; không chạy template để tạo fake metric. `actualTargetId` có thể là `OOD`; các target khác dùng UUID thật. Top-1 phải là phần tử đầu Top-3, hoặc null khi không có candidate. userDecision gồm CONFIRMED/CORRECTED/MANUAL/NOT_SELECTED. Không ghi cosine thành xác suất đúng; recognitionStatus không đồng nghĩa accuracy.

```bash
node scripts/record-ai-feedback.cjs --input /absolute/path/consented-case.json
node --test scripts/ai-feedback/validate.test.cjs
```

Tool không upload hoặc sửa model/DB. File local quyền0600 khi tạo mới; chỉ giữ trong máy kiểm thử, không commit/push hoặc chia sẻ log chưa review. Người kiểm thử có thể rút consent và yêu cầu xóa dòng theo testCaseId; định kỳ review/xóa log sau khi chốt báo cáo, không giữ vô hạn. Chưa triển khai hệ thống quản lý retention/consent cho production.

Mọi dòng có `independentFinalTestEligible=false`. Feedback đã xem để chỉnh UX/model là development evidence; không tái sử dụng làm independent final test. Muốn lưu ảnh cho nghiên cứu cần consent riêng, quyền sử dụng, thời hạn giữ/xóa và nơi lưu được phê duyệt; tool hiện tại từ chối ảnh, không cung cấp chế độ bật lưu ảnh.

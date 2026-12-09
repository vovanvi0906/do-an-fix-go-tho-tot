# FixGo object detection — trạng thái sau recovery

05/12/2026. **Đã main train và independent evaluate; model chưa đạt, detector DISABLED.** Overall DoD còn INCOMPLETE vì chưa có qualified candidate cho Customer App.

- Khảo sát 76/76 classes; 91 canonical/alias queries; 58 class có candidate khớp hoặc liên quan, gồm 16 semantic ambiguities.
- 1 class Sink được approve cho trial, 1 target cấu hình, **0 released detector targets**.
- 151 positives +15 main negatives +40 OOD; main Train/Val/Test **115/25/26**. Creator/hash/pixel/dHash leakage audit PASS theo phạm vi kiểm tra.
- Main YOLOv8n640 CPU: 9 epochs thực tế, early stop, 280.927s cumulative epoch time. Checkpoint mới, không dùng smoke làm candidate.
- Independent test: **P22.22%,R8.33%,F1 12.12%,mAP50 12.29%,mAP50-95 6.71%,negative/OOD FPR23.81%**. Acceptance FAIL, criteria vẫn proposed.
- CLIP presence baseline đã đo; model registry `fixgo-sink-main-v1-experimental`, không kích hoạt. Health CLIP online và multipart upload HTTP200.
- Recovery37 Python tests PASS; active weights và READ ONLY catalog checksum unchanged. Không DB write/migration/paid cloud/commit/push/merge.
- 7 AIR empty labels cách ly;15 OUTLET mixed polygons có envelope proposals riêng; raw giữ nguyên. Không chặn main vì các ảnh đã exclude.

[Báo cáo recovery đầy đủ, metric artifacts, blockers và lệnh mở app](recovery/RECOVERY-REPORT.md) · [Coverage 76 classes](recovery/COVERAGE-MATRIX.md) · [Checklist](TASK-CHECKLIST.md).

Chưa có model mới đủ điều kiện nghiệm thu. User có thể mở app kiểm CLIP hiện tại; không cần bật failed model, gửi lại key, tìm dữ liệu hay viết training code.

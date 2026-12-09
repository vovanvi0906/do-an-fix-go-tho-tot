> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Môi trường training

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

| Property | Value |
|---|---|
| Python | 3.14.4 |
| Torch | 2.14.1 |
| Ultralytics | 8.4.188 |
| Roboflow | 1.7.5 |
| CUDA usable | False |
| XPU usable | False |
| Free disk bytes snapshot | 16302477312 |
| Available RAM bytes snapshot | 5395337216 |

Inference .venv không bị pip install SDK. .venv-detector dùng overlay .pth đọc các dependency nặng hiện có, cài riêng roboflow/toolbelt/filetype/avif/typer; đây không phải environment hoàn toàn hermetic vì tái dùng heavy packages. requirements-detector.txt pin package và environment-report.json ghi versions thật. pip check đã chạy không broken requirements.

Resource guard giữ6GiBdisk reserve, kiểm RAM/disk trước tải và train, bounded source archives128/512MiB, expanded2GiB/source. Data hiện khoảng739MiB lúc đo; không xóa dataset/model cũ. Local CPU-only, không chạy100 epochs full catalog. Smoke CPU2threads320batch2; wall5.884s chỉ cho2training images. Peak RSS đo ở tiến trình load+onevalimage khoảng756MiB, không phải peak training. Cloud notebook chưa chạy, không có GPU cloud hay chi phí được tạo.

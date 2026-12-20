# FixGo — AWS production deployment readiness

Kết luận hiện tại: **DEMO_CONFIG_READY / MERGE_APPROVAL_PENDING / AWS_NOT_EXECUTED**. Đây là bộ cấu hình và bằng chứng kiểm thử local; chưa triển khai AWS/Vercel hoặc chạy EAS Build/Submit/Update. Chỉ đã tạo/link metadata Worker EAS project theo phê duyệt riêng. Baseline đã xác minh sau fetch: `dce73368cdbd95a1a7d51d3dfa3f72227d12b5da`; nhánh `deploy/aws-production`. Ngày báo cáo theo phiên người dùng: 20/12/2026, Asia/Ho_Chi_Minh.

Hiện hành: **AWS Demo experimental/0.60 đã được owner duyệt và implement riêng**, giữ production hardening, real inference, padEvaluated=false và fail-closed; commercial evaluated-only. DemoCompose/templates/Caddy riêng, peer-IP allowlist, targeted104tests và local runtime HTTPS/WSS/ready200PASS. [Runbook](07-aws-deployment-runbook.md), [tests](11-test-plan-and-results.md), [commit groups](14-handover.md). Chưa AWS/device/human Face acceptance, commit/merge hoặc cloud build. Các snapshot Phase2/3/PAD/provider/core proposals phía sau không thay scope đãduyệt.

Đọc [tóm tắt](00-executive-summary.md), [kết quả test](11-test-plan-and-results.md), [tracker](13-progress-tracker.md) và [handover](14-handover.md) trước khi chạy bất kỳ lệnh thay đổi cloud nào. Không có push/merge/SSH hay giao dịch thật trong phiên này.

| Tài liệu | Nội dung |
|---|---|
| [01](01-codebase-audit.md) | Audit source và runtime |
| [02](02-production-architecture.md) | Kiến trúc, network, budgets |
| [03](03-environment-inventory.md) | Inventory biến môi trường |
| [04](04-ai-model-artifacts.md) | Artifact byte size, SHA256, nguồn, license |
| [05](05-database-migration-backup.md) | Migration, import, backup, recovery |
| [06](06-docker-production.md) | Images, Compose, Caddy |
| [07](07-aws-deployment-runbook.md) | Các bước laptop/AWS, điều kiện dừng |
| [08](08-vercel-admin-deployment.md) | Admin Web |
| [09](09-mobile-production-build.md) | APK / Expo / EAS |
| [10](10-security-checklist.md) | Security boundaries và tồn tại |
| [12](12-update-and-rollback.md) | Cập nhật / rollback |
| [17](17-phase3-release-readiness.md) | PAD14câu, EAS, integration/load, git review/commit groups và ba release gates |

File triển khai: `docker-compose.prod.yml`, `deploy/production/*`, `scripts/production/*`. Templates chỉ chứa placeholders. Log trong `evidence/` là kết quả thực thi, không phải kỳ vọng. PASS của một check không nâng trạng thái toàn giai đoạn nếu các check còn lại chưa đạt.

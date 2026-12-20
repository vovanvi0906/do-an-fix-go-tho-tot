# Kiến trúc production

```mermaid
flowchart LR
  A[Admin Vercel] -->|HTTPS/WSS| C[Caddy 80/443]
  M[Customer / Worker APK] -->|HTTPS/WSS| C
  C --> B[Backend 3000]
  B --> P[PostgreSQL 16 + PostGIS]
  B --> R[Redis 7 + BullMQ]
  B --> I[AI 8000 CPU 1 worker]
  I -->|Startup catalog| B
  B --> E[Firebase / Cloudinary / SMTP / ESMS]
```

Network data/internal chứa Postgres/Redis/backend; app/internal chứa backend/AI/Caddy. Egress bridge chỉ cho ba app cần outbound (Caddy ACME, backend integrations, AI URL image fetch); Postgres/Redis không join egress. Không có host ports cho 5432/6379/3000/8000. Chỉ Caddy publish TCP 80/443, mặc định 127.0.0.1; AWS phải chủ động đặt CADDY_BIND_IP=0.0.0.0 sau phê duyệt. Không chạy song song development Compose trên AWS.

| Service | Memory ceiling ban đầu | CPU quota |
|---|---:|---:|
| AI | 3 GiB | 1.5 |
| Backend | 1 GiB | 0.75 |
| Postgres | 768 MiB | 0.75 |
| Redis | 256 MiB, maxmemory 160 MiB/noeviction | 0.25 |
| Caddy | 128 MiB | 0.25 |

Tổng ceiling khoảng 5.125 GiB, không phải số đã đo full stack. CPU quotas được overcommit, cần đo latency dưới tải trên EC2 2 vCPU. AI một Uvicorn worker; OMP/MKL/BLAS initial limit 2. Local probe thấy Ultralytics đổi torch threads lên 8 trên máy nhiều CPU: biến OMP không bảo đảm thread count cuối cùng. Trên EC2 2 logical CPU code Ultralytics tính số khác; phải đo và điều chỉnh resource/thread control trước nghiệm thu, không lấy local latency làm cam kết AWS.

Persist Postgres, Redis AOF, Caddy TLS/config; model weights/cache read-only từ thư mục deployment riêng. Backend /logs có volume riêng nhưng mobile.log chưa có file rotation nội bộ: cần logrotate/retention riêng trước chạy dài hạn, Docker log rotation chỉ áp dụng stdout/stderr.

Thứ tự: Postgres/Redis healthy → migrate riêng → Backend ready → AI load/copy catalog → AI ready → Caddy. Không để Backend depends_on AI để tránh vòng chờ catalog. Hiện AI readiness chủ động fail vì PAD approval rỗng; Observer nghiên cứu đã được loại khỏi production theo registry và owner approval; không bỏ depends_on để mở public trước khi xử lý blocker.

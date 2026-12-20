# Database migration, backup và recovery — Phase 2

Source workflow và disposable tests đã được duyệt; **không có quyền thao tác database thật**. Production dùng chain `server/prisma/production-baseline` được copy vào image `prisma-production/migrations`; luôn chỉ định `--schema prisma-production/schema.prisma`. Original20files/checksums giữ nguyên, không db push/reset.

Rootcause: db push lịch sử không được ghi đầy đủ trong migration SQL. Schema c431ac3 đã có services.targetId nhưng init không tạo; replay lỗi đầu ở20261114000000_symptom_catalog_v3. Candidate baseline được lấy DDL-only read-only từ public schema PG16.4, không rows. [Baseline README](../../server/prisma/production-baseline/README.md) là quy trình chi tiết/preconditions/recovery/future migrations cần review.

| Trường hợp | Workflow sau approval riêng | Gate |
|---|---|---|
| DB rỗng | release.sh migrate-reviewed | Full production chain, migrate status, schema/custom checks |
| Existing restored DB schema/history khớp | backup → release.sh adopt-baseline-reviewed → migrate-reviewed | 20checksums/records finished, drift empty, exact custom metadata, archive20records |
| Mismatch/schema drift | STOP | Không resolve/baseline/db push để che khác biệt |
| Interrupted sau archive | Review state rồi retry adoption | Archive nguyên20records; idempotent/resume tested |
| Hủy trước forward migrations | restore-legacy-history-reviewed | Backup trước; giữ baseline attempt history, không đổi business data |
| Có forward migrations/data changes | Recovery DB riêng từ verified backup | Không metadata rollback hoặc restore đè DB không rỗng |

Các lệnh trên chỉ là runbook; chưa thực hiện trên DB thật. Fresh baseline, restored synthetic catalog fixture, schema drift/FKs/extensions/functions/triggers/checks/indexes, interrupted recovery, future migration và backend startup PASS. 28functions/51triggers/168constraints/159indexes/2requiredextensions được so exact trước/sau; source/roundtrip pinned variants giải thích trong README. Global trigger count52 có thêm topology, không phải bỏ trigger public.

## Backup/import/cutover

Dùng backup.sh tạo custom pg_dump + SHA256; restore.sh --restore-reviewed-empty-database chỉ restore target rỗng bằng single transaction và từ chối DB có user tables. Giữ encryption/bank/template keyrings, extension versions, archived history và approved app/image versions cùng backup. Không giữ dump/privatekeys trong repository. Backup offline/off-host retention và RPO/RTO do owner chốt; kiểm thử từ bản backup thực tế được phép trước cutover.

Với database hiện hữu không restore đè/drop/reset để vượt guard: tạo isolated recovery DB, restore/verify, review delta và cutover riêng. Freeze writers/migrations khi adoption; backup trước mọi reviewed history operation. History rollback không phải schema/data downgrade. Không seed/import/clear_services tự động; cần duyệt nguồn dữ liệu và kiểm tra users/roles/ownership/orphans/catalog/targets/service relations/financial ledgers.

Phase2 backup.sh/restore.sh thực thi trên tmpfs PG16/PostGIS full baseline + synthetic probe: checksum,restore,readback,nonempty refusal PASS. baseline-qa.py riêng restore schema/history +1category/1target/2services tổng hợp, một targetIdNULL, metadata stable. Không có customer rows/biometrics thật được export. Persistence qua host/container recreate và full production RPO/RTO chưa test.

Evidence: phase2-baseline-results.json; phase2-disposable-db-results.json; phase2-business-results.json; phase2-backend-image-results.json. Original-chain failure logs/Phase1 evidence giữ nguyên, không tuyên bố legacy chain đã được sửa.

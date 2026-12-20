# Production baseline — source workflow approved, real DB cutover not authorized

Chủ dự án đã duyệt chain production mới và isolated testing. Không sửa20migration files cũ hoặc20records/checksums; giữ dữ liệu nghiệp vụ. Không chạy workflow trên database local thật/production trước cutover approval riêng.

## Root cause và snapshot

Schema commit đầu sau tách apps c431ac3 (11/11/2026) đã có ServiceTarget/services.targetId nhưng init migration 27/08 không tạo chúng. scripts/lib/migration-chain.cjs ghi nhận lịch sử db push. Lỗi replay đầu20261114000000_symptom_catalog_v3 dùng cột chưa được tạo; không phải migration xóa cột. Thiếu DDL feedback/FSM khác nên thêm targetId không đủ.

migration.sql là public schema-only từ PG16.4 read-only, không row data/owners/ACL. CREATE SCHEMA IF NOT EXISTS public; required postgis/btree_gist; business functions/triggers/checks/indexes giữ nguyên. Hai VoucherRedemption relations explicit NoAction/NoAction đúng REFERENCES defaults của SQL/current DB, không ALTER thật.

custom-objects.json là source metadata; custom-objects-roundtrip.json là dump/reparse canonical. Bốn CHECKs deparse khác casts/parentheses (admin_notifications.section, worker_notifications.category/target, order_travel_locations.coords) nhưng tương đương; adoption chỉ nhận một trong hai full pinned snapshots, không wildcard/ignore constraints. legacy-checksums.json giữ20checksums; oldfiles còn tại prisma/migrations.

## Chuẩn bị chain

Dockerfile copy schema.prisma và toàn thư mục production-baseline sang `/app/prisma-production/migrations`, schema nằm `/app/prisma-production/schema.prisma`. Production migrate deploy/status/resolve phải dùng `--schema prisma-production/schema.prisma`; không dùng chain development cũ hoặc db push/reset. Original chain vẫn không replay được và được giữ làm history.

Fresh DB: migrate deploy chain mới trực tiếp; không adopt. Existing DB: backup + verified restore trước, maintenance, không concurrent migration/app DDL; dùng `release.sh adopt-baseline-reviewed` sau approval riêng. Script giữ session advisory lock, kiểm tra20 legacy records finished/checksum khớp, Prisma drift empty và exact custom metadata trước khi archive. Chuyển nguyên bảng vào `fixgo_migration_archive._prisma_migrations` bằng transaction rồi official Prisma migrate resolve baseline. Không business DML.

## Backup, rollback, recovery

1. Lưu verified custom pg_dump + sha256 trong private backup directory; test restore vào DB rỗng riêng, xác minh schema/custom objects/rowcounts/business constraints và giữ keyrings. Không dump vào Git/chat. Freeze migration/app writers cho cutover; backup history và audit state.
2. Lỗi trước archive: public history còn nguyên; dừng review mismatch, không resolve để che drift.
3. Lỗi sau archive commit nhưng trước resolve: nguyên20records ở archive. Sau kiểm tra trạng thái, chạy lại reviewed adoption; script resume khi không còn public history. Nếu đã resolve thì idempotent verify baseline và return.
4. Hủy adoption trước migration mới: reviewed `release.sh restore-legacy-history-reviewed` backup trước rồi chuyển baseline attempt history vào archive và nguyên bảng legacy về public trong transaction; không revert business schema/data. Không tự khởi động legacy migrate deploy vốn hỏng. Recovery cycle đầu và re-adopt đã test; attempt table có sẵn ở chu kỳ tiếp theo gây fail-closed, cần review/retention thủ công thay vì xóa archive.
5. Sau forward migration: script từ chối history rollback. Chỉ rollback application khi schema backward-compatible; nếu cần DB recovery dùng verified backup vào recovery DB riêng, review data delta/queue consistency/cutover. Không restore đè DB đang có dữ liệu hoặc coi metadata rollback là schema downgrade.
6. Không xóa/archive prune20records cũ trong Phase2. Retention/access/backup off-host do owner chốt trước cutover.

## Migration tương lai

Giữ baseline bất biến sau adoption. Dùng prepared chain (schema hiện hành + production-baseline as migrations) trên disposable để tạo migration mới; review SQL, customDDL và expand/contract/backfill. Đưa thư mục timestamp mới vào production-baseline, giữ manifests baseline phục vụ adoption các DB chưa chuyển. Prisma schema/client cập nhật tương ứng; test fresh toànchain và restored/adopted + migrate deploy, data/FKs/custom checks, backend startup trước khi review release. Baseline metadata không tự regenerate trong runtime. Adoption phải thực hiện ở baseline-compatible schema/release trước khi deploy các forward migrations làm thay đổi schema; không resolve legacy DB thẳng tới latest khi baseline drift.

## Kết quả isolated

scripts/production/baseline-qa.py PASS fresh/drift/validatedFKs; restore actual schema/history metadata + synthetic1category/1target/2services (một targetIdNULL); archive20records, injected interruption/retry/idempotence; compare28functions/51triggers/168constraints/159indexes/2requiredextensions; reviewed metadata recovery/re-adopt; futuremigration apply và refusal of unsafe rollback. Không clone customer/biometric data. Backend image startup và123business/496unit regression PASS. backup.sh/restore.sh trên full baseline synthetic probe cũng PASS. Evidence docs/aws-production-deployment/evidence/phase2-baseline-results.json, phase2-disposable-db-results.json, phase2-backend-image-results.json.

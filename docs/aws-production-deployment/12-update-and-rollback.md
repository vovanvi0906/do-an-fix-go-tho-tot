# Update và rollback

> AWS Demo đã dùng scope/override riêng theo07. common.sh tự chọn prod+demoCompose từ private compose.env; giữ cùng project fixgo-demo/scope/allowlist/keyring khi update/rollback, không chạy raw productionCompose để vận hành demo. Rollback vẫn cần reviewed prior image/config/schema compatibility; lần đầu chưa có releasepair thì stop an toàn, không giả rollbackPASS. Chưa thực thi update/rollback AWS.


## AWS — update, cần phê duyệt release/deploy

WD /opt/fixgo/source. Lưu full SHA/image digest/config revision hiện chạy vào release ledger private (không lưu secret values trong Git). Verify backup trước thay đổi. Checkout release mới đã được review; giữ model manifest/weights hashes và keyring phù hợp.

```bash
export FIXGO_COMPOSE_ENV=/opt/fixgo/deploy/private/compose.env
export FIXGO_BACKUP_DIR=/opt/fixgo/backups
scripts/production/backup.sh
scripts/production/release.sh build
scripts/production/release.sh migrate-reviewed
scripts/production/release.sh start
scripts/production/release.sh status
FIXGO_SMOKE_ORIGIN=https://YOUR_APPROVED_HOST scripts/production/smoke.sh
```

Trước build chỉnh RELEASE_ID bằng full SHA đúng checkout. Kỳ vọng backup valid, hai image build tuần tự, migrations forward-only, health/readiness và business smoke đạt. Lỗi build giữ version hiện tại; lỗi migration giữ DB state để review, không tự rollback schema. Không chạy full rollout với blockers từ 00.

## AWS — application rollback, cần phê duyệt rollback

WD /opt/fixgo/source. Đầu tiên xác minh version cũ tương thích schema hiện tại, payload queues và template/model versions; không rollback nếu schema đã bỏ field bắt buộc cho app cũ. Đặt RELEASE_ID trong private compose.env về prior reviewed SHA (image phải còn local/registry approved); giữ compose/config tương thích hoặc checkout config revision đã review riêng.

```bash
scripts/production/release.sh rollback-app-reviewed
scripts/production/release.sh status
FIXGO_SMOKE_ORIGIN=https://YOUR_APPROVED_HOST scripts/production/smoke.sh
```

Lệnh dùng --no-build --pull never, không sửa DB schema. Thiếu image hoặc readiness fail → DỪNG; kiểm tra prior digest/config và không dùng latest để chữa lỗi. Không xóa PostgreSQL/Redis/TLS volumes. Queue payload schema thay đổi có thể làm version cũ không đọc được; drain/reconcile cần quyết định riêng, không xóa queue.

## Database recovery là thao tác riêng

Restore backup vào DB/Compose project mới rỗng, kiểm checksum, extensions, history, counts và relations; sau đó xin duyệt cutover. Không tự down-migrate hay restore đè database đang hoạt động. Xem05. Xác định RPO/RTO và thời điểm chấp nhận mất dữ liệu với chủ dự án trước recovery. Bank/Face encryption keys và Firebase/Cloudinary references phải còn tương thích snapshot.

## Kiểm log / tài nguyên

WD /opt/fixgo/source; read-only sau khi có quyền AWS:

```bash
scripts/production/release.sh status
source scripts/production/common.sh
compose logs --tail 100 backend ai-service
```

Không paste private logs chứa user/provider data ra issue công khai. Check OOMKilled/restart count, DB readiness, Redis memory/noeviction errors, queue retries và disk trước mỗi update. Application rollback script mới được shell/static validation; full production rollback chưa thực thi vì AI/full-stack blockers.

## Baseline history recovery (Phase2)

Adoption/metadata recovery đã test trong disposable; không tương đương business/schema rollback. Trước mọi reviewedadoption/restorelegacyhistory, backup.sh giữcustomdump+checksum. Interruptedarchive còn nguyên20records; retryofficialresolve sau preconditions. `release.sh restore-legacy-history-reviewed` giữbaselineattemptarchive rồi trả20recordstable vềpublic; chỉtrướcforwardmigrations, không businessDML. Forwardmigrationapplied → refusehistoryrollback. Không chạylegacybrokenmigrate saumetadatarecovery. Recoverycyclethứhai attempttablenamecollision sẽSTOP, cầnretention/state reviewkhôngxóaarchive.

Schema/datadowngrade cầnrecoveryDB riêng từverifiedbackup, kiểmtransactiondelta/queues/keyrings/cutover; restore.sh từchối DBkhôngrỗng. Chỉrollbackapp nếu DB/API/queue backwardcompatible. Xem baselineREADME/05 choquytrìnhcụthể; fullstackupdate/rollback vẫnNOT_RUN, realDBoperation cầnapprovalriêng.

## Phase 3 audit bổ sung

App RELEASE_ID clean/fullSHA guard có, nhưng tag không tự bảo đảm immutable content. PG16-3.4-alpine/Redis7-alpine/Caddy2.10-alpine và base Node/Python tags còn mutable; ghi exact image IDs/repository digests cùng release ledger, pin digest qua review trước rollout lặp lại. Không dùng QA dirty-worktree tag làm release, không rebuild đè prior release tag, không dùng backend image cũ chưa vá runtime CVE làm rollback target.

`start` fail không tự khôi phục traffic; đây không phải rollout atomic/blue-green. Phải giữ old compatible stack/config cho đến smoke mới PASS và có maintenance plan. `rollback-app-reviewed` giữ schema/volumes nhưng không tự chứng minh DB/API/queue/model/template compatibility. So sánh migration diff, removed fields/enums/constraints, job names/payload, embedding dimension/model hash/crop version và Face/Bank keys trước chấp thuận. Rollback thiếu image sẽ dừng, không pull/latest/build thay.

Phase3 test persistence/restart của isolated combined dependencies không là application rollback giữa hai version. Full app rollback **NOT_RUN** vì chưa có cặp reviewed good/prior releases, PAD vẫn chưa ready. Phase2 metadata recovery/future-migration/interruption results giữ nguyên vì source liên quan không đổi; không chạy lại DB thật hoặc tự down-migrate. Startup/config failure rehearsal và exit states nếu chạy nằm trong phase3-stack-results.json; không suy từ SIGTERM exit code thành mọi in-flight job đã drain.

Trước AWS owner cần ký release ledger gồm current/priorSHA, image IDs/digests, config revision, migration head, model manifestSHA, key IDs (không key values), backup checksum/time, compatibility review, traffic recovery và RPO/RTO. Backup retention script có xóa expired backups sau verified new dump; cần phê duyệt retention trước bật scheduler, Phase3 không chạy cleanup laptop.

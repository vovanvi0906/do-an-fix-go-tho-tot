# Handover — hoàn tất deployment demo

Mục tiêu hiện hành: **đưa hệ thống local đang hoạt động lên AWS để bảo vệ khóa luận**, giữ Face/PAD thật, cash/direct settlement, commission và ví. Không provider mới, corpus bắt buộc, model retraining/UI redesign hoặc remote push mới. Chi tiết chính sách và lệnh operator trong07; không làm lại các phase.

## Trạng thái cuối và việc owner thực hiện tiếp

**Scope Face demo đã được phê duyệt và triển khai**, không xin lại approval đó. Source/demo config đủ điều kiện review sau targeted tests; chưa stage/commit/merge/deploy. Owner review toàn186paths (+12so với174) và6groups; phê duyệt commit+merge cụ thể là bước dừng hiện tại.

Sau approval commit/merge/push riêng: chốt AWS host/SSH/domain/TLS/IP hoặcVPNallowlist; chọn nơi build đủdisk, approvedtestDB/snapshot/consent và compatible privatekeyrings. Payload/source/model/config/DB matrix đã hoàn thiện trong07. Cloud/data/build/cost authorization chưa được cấp trong task này.

Không còn cần corpus60người/provider/sandbox/remote-push workstream để demo. APK/Vercel dùng08/09, owner kiểm/reuse Worker signing trước build và giữ Firebase hiệnđanghoạtđộng; không tự generate/replace keys. Human Face/fullorder/cashcommissionwallet/device/AWS acceptance cònNOT_RUN.

## Commit groups đề xuất — chưa stage hoặc commit

1. `feat(db): add reviewed production baseline adoption` — production-baseline/schema/adoption/test metadata, giữ nguyên20legacy migrations.
2. `fix(deps): remediate runtime dependencies` — server package/lock/overrides và Cloudinary compatibility/evidence. Runtime auditPASS cũ,22dev moderate residual review riêng.
3. `feat(deploy): add hardened AWS packaging and readiness` — Backend/AI health/config/tests, Docker/Compose/Caddy/templates, Vercel config; gồm scope demo đã được owner duyệt và targeted-check trong07.
4. `fix(mobile): separate Worker identity and make release checks reproducible` — identity/profiles/plugin/buildvalidator, tests/Jest fixes và dead copies đã review; không signing/EASbuild/Firebase đổi mới.
5. `test(deploy): add release verification and manifest tools` — deployment/QA probes, baseline/business fixture fixes, manifest XML validator, env inventory pruning. Không private data/rawlogs/artifacts.
6. `docs(deploy): record thesis demo scope and handover` — các tài liệu hiện có và sanitized evidence/manifests. Đã loại diff2financial-audit provider proposals; giữ audit gốc, không có gateway workstream.

Phân path/hunk theo dependencies khi owner duyệt; không tự stage toàn worktree. phase3-git-review.json có danh sách/hash/category cuối (186paths,0secret-indicator findings,20migrationchecksMATCH; fullpatchapply lênmainPASS bằngindex tạm, indexthật/staging khôngđổi), secret scan là heuristic không blanketcredential clearance. 20migrationchecks phải khớpHEAD+pinned. Tại check hiện tại main/branch cùng baseline; chưa committed candidate để test merge tree; temporary-index apply check dùng full tracked+untracked patch, không đụng index thật. Sau được phép commit, kiểm remote divergence/integration tree và chỉ chạy affected checks; không fetch/checkout làm hỏng dirty tree.

## Trình tự AWS sau approval

Review/approval commit+merge → candidate SHA → host/SG/TLS/privateenv → models checksum → approvedtestDB/backup/restore/baseline → build trênmáyđủchỗ → dependencies/migrate/start → Admin Vercel và2APK → test existing full flow thật → record evidence/limitations. Commands ở07/08/09/05. Scope contract đã hoàn tất; chỉ thực thi AWS sau approval và privateinputs/host/data/build thật đã chuẩn bị.

**AWS chưa nghiệm thu:** real Face proof/checkin, order lifecycle COMPLETED, cash payment/commission/ledger/wallet, APK login/Socket.IO/notification, Google/OTP/upload theo phạmvi, EC2 load/persistence/backup và rollback giữa2release. Existing local synthetic/diagnosticPASS chỉ chứng minh phạmvi cũ. Không giao dịchtiền thật hoặc cậpnhậtstatus/balance thủcông để demoPASS.

Snapshot/resource trước giữ nguyên: localCA HTTPS/WSS20checksPASS; boundedload không EC2 capacity; rollback fullpairNOT_RUN; private QA volumes/modelbundle không bị xóa. Commercial PAD metrics null, chưa có evaluation approval; demo truthful ready không thay đổi điều này. Dataset60người/1.200trial là optional nghiên cứu nội bộ, không điều kiện bắt buộc demo.

## Current research recovery note —06/12/2026

The user approved graduation/noncommercial scope; model/data usage must remain RESEARCH_ONLY where NC data is used. Quality gates remain unchanged. Current v2 is NOT EXPORTED/TRAINED:350 new structurally valid images,5 positive manual repairs/13 boxes,2 full-image verified negatives, and a separate1946-row review/rights/quarantine preview. Recomputed grouping found protected/split issues; v4 has24 reserved candidates and is NOT LOCKED. Failed GPU model stays DISABLED; CLIP/customer-confirmation/database-service flow unchanged. Validation-only crop hybrid and640/960 diagnostics executed with tradeoffs, not release qualification. See [current master report](MASTER-IMPLEMENTATION-REPORT.md) and `recovery/codex-evidence/v2-research-quality-audit.json` for authoritative current numbers. Older measurements below are scoped historical evidence.

> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Testing results

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Executed

|Scope|Command|Result|Evidence|
|---|---|---|---|
|New Python gates/adapter|PYTHONDONTWRITEBYTECODE=1 ai-service/.venv-detector/bin/python -m unittest discover -s ai-service/eval -p 'test_detect*.py'|31 PASS|evidence/python-tests-final.txt|
|Previous selected object tests|unittest.TestSuite15 case, excluding training/before_after/legacy_routes|15 PASS|evidence/previous15-tests.txt|
|Backend regression|cd server; npm test -- --runInBand src/modules/orders/diagnosis|66 PASS/9 suites|evidence/backend-regression-final.txt|
|Customer regression|cd customer-app; npm run test:ci -- --testPathPattern='diagnosis\|aiScanUi\|objectRecognitionFlow\|aiService'|55 PASS/11 suites|evidence/customer-regression-final.txt|
|Backend build|cd server; npm run build|PASS|evidence/backend-build-final.txt|
|Customer types|cd customer-app; node_modules/.bin/tsc --noEmit|PASS|evidence/customer-typecheck-final.txt|
|Customer web export|cd customer-app; node_modules/.bin/expo export --platform web --output-dir /tmp/fixgo-detector-customer-web-final|PASS|evidence/customer-build-final.txt|
|New backend file lint|eslint detector-result.js detector-result.spec.js scripts/snapshot-detector-catalog.cjs|PASS|evidence/new-files-lint.txt|
|Lint including existing resolver|eslint scope included diagnosis-resolver.js|FAIL formatting|evidence/resolver-lint-final.txt|

Tests dùng fixtures/mocks để chứng minh gates và API/business behavior; không thay independent model evaluation. New Python tests cover missing/invalid/unmapped labels,negative semantics,zip traversal/symlinks/budgets/duplicate members,resume ranges,grouping/conflicting labels/split leakage,source approval,ontology IDs,loader task/class/hash/release/flag,boxes/timeout/multi-business-target/CLIP fallback. Runtime real key/download/normalization/smoke training có evidence riêng.

Không full repository suite, Android/iOS build, physical E2E hoặc line coverage. Không chạy npm run lint --fix toàn repository vì có nhiều thay đổi user; resolver compact formatting giữ nguyên, không tuyên bố lint toàn phạmvi PASS. No new lint script invented for Customer project.

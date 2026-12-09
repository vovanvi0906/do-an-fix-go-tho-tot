# Customer App preview readiness

**Status: NOT READY FOR APP INTEGRATION — default remains unchanged.** This run adds no route, feature flag, mobile component or service registration. Research artifacts are local and not read by the live app. Setting a guessed flag will not enable this index. The existing Customer App and its YOLO V2 Experimental Preview continue as they were before this task.

Reason: 23 new test positives across 8/15 target groups, subtype gaps, 43 OOD, and insufficient accepted precision/coverage. Raw ranking gains do not grant official support. Default-off preview implementation is conditional on sufficient evidence, as requested; condition not met here.

Use now: inspect ontology, reference provenance, calibration lock and offline comparison; run `validate_run.py` to verify existing artifacts without inference or DB mutation. The previous [Customer App guide](../v2-final-evaluation/CUSTOMER-APP-USER-TEST-GUIDE.md) describes the existing preview only, not this research index.

When a future run passes gates, prepare a separate development adapter/process, concurrency 1 and an explicit default-false flag; never replace active detector/CLIP modules. Request flow: image → candidate target UUIDs + unknown reason → customer confirms/selects a target → backend queries active services/prices from DB. Scores must be labeled cosine/calibrated score, not probability. No fault field, fabricated service/price or automatic order/payment. Unknown/low confidence must leave the full catalog manual picker available. Keep rollback by turning off only the new adapter.

Before app testing, verify catalogVersion, target UUID activity, index fingerprint, per-subtype support and immutable weights; then test camera/library/user crop, multiple objects, low-light/blur and unrelated photos. Confirmation is mandatory even for a gated top suggestion. No live order, payment, DB writes or customer uploads were generated during this research task.

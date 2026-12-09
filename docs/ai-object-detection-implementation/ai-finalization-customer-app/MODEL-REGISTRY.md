# Final model registry

RESEARCH_ONLY. Snapshot metadata và hash; không kích hoạt, xóa hoặc ghi đè model.

| Version | Role | Release | Checksum | Eval integrity | Acceptance approval |
|---|---|---|---|---|---|
| fixgo-ac-smoke-v1 | NOT_IN_OBJECT_FLOW | EXPERIMENTAL | PASS | None | False |
| fixgo-mc10-stage2-v1-experimental | BENCHMARK_EXPERIMENTAL | EXPERIMENTAL | PASS | True | False |
| fixgo-mc10-v2-experimental | SERVING_EXPERIMENTAL | EXPERIMENTAL | PASS | True | False |
| fixgo-sink-main-v1-experimental | NOT_IN_OBJECT_FLOW | EXPERIMENTAL | PASS | True | False |
| multiservice-observer-v1/crack | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |
| multiservice-observer-v1/general | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |
| multiservice-observer-v2/crack | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |
| multiservice-observer-v2/general | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |
| multiservice-observer-v2-gated/crack | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |
| multiservice-observer-v2-gated/general | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |
| multiservice-observer-v2-tested/crack | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |
| multiservice-observer-v2-tested/general | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |
| multiservice-observer-v3/crack | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |
| multiservice-observer-v3/general | NOT_IN_OBJECT_FLOW | EXPERIMENTAL_NOT_DEPLOYED | PASS | None | False |

CLIP local cache và các weights rời được liệt kê đầy đủ trong evidence/model-registry.json. CLIP là baseline/fallback; YOLO category chỉ telemetry, không phải gate target. V2 hiện chạy preview10 class; full66 và hybrid chỉ offline benchmark. Các observer/smoke/legacy artifact không nằm trong object inference flow; thiếu approval được giữ nguyên. Face weights chỉ inventory hash, không sửa hoặc đánh giá FaceID/PAD.

Defaults code vẫn detector=false; preview V2 đang chạy do opt-in có trước. Production từ chối manifest EXPERIMENTAL. Rollback về CLIP bằng dừng riêng process AI rồi chạy OBJECT_DETECTOR_ENABLED=false; không đổi DB/weights. Full-catalog adapter enabled=false và activationAllowed=false.

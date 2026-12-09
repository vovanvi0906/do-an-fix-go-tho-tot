# Execution tracker

| Yêu cầu | Status | Evidence |
|---|---|---|
| Recover checkpoints và stack | DONE | Prior artifacts locked; runtime-checks.json |
| Final model registry | DONE | Manifests, archived weights, CLIP cache, runtime config allowlist, checksums |
| Customer AI flow | SOFTWARE_DONE | Hook/API/UI/backend tests, readonly catalog contract |
| UX review | DONE_WITH_DEVICE_LIMITS | CUSTOMER-FLOW-REVIEW.md; không thiết kế lại toàn app |
| Safe experimental mode | VERIFIED_EXISTING_POLICY | V2 opt-in giữ nguyên, full66 default-off, production rejection tests |
| Real device preparation | PREPARED_CONNECTIVITY_PASS | Installed debug build; USB8083 workaround; LAN probes |
| Feedback log | PREPARED_NO_REAL_RECORDS | Strict opt-in CLI,10 validator tests; không image logging |
| Final software checks | PASS219 | Customer91 + Backend74 + AI44 + Feedback10; TS/diff |
| Thesis package | DONE | Existing source metrics, protocols và bounded claims |
| Real device flow / authenticated upload E2E | NOT_VERIFIED | Người dùng phải trực tiếp chạy checklist |

Legacy UI test ban đầu giả định service được chọn ngay sau scan; đã sửa fixture và test tương tác xác nhận target rồi chọn service, không nới guard. USB probe ban đầu đóng stdin quá sớm; probe giữ input mở xác minh HTTP200. Whitespace check chỉ áp dụng source/docs/JSON, raw test logs giữ nguyên. Không có unresolved software test FAIL.

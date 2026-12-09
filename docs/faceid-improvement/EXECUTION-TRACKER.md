# Execution tracker

| Nhóm | Trạng thái | Evidence / kết quả |
|---|---|---|
| Audit/source intake | DONE | 34 artifacts read/hash matched; toàn working tree snapshot |
| Capture regression | DONE | 6/6 restored; backend selected regressions 225 pass |
| Explicit consent | DONE | Default false + reset false, không camera/session trước chọn; Worker tests |
| Admin mismatch | DONE | API được nối supervised policy theo lựa chọn user; không còn form duyệt vô hiệu hóa |
| Supervised enrollment | DONE_SOURCE_AND_ISOLATED_TEST | Pending encrypted candidate → one-time Admin attachment → trusted; no Daily; runtime DI và DB triggers |
| Public identity dataset | DONE_WITH_LIMITS | ORL 400/40, FEI part1 700/50; rights/duplicate/pair/split evidence |
| YuNet/SFace baseline | REAL_MODEL_VERIFIED | Runtime .60/sharpness60; low acquisition; CI/calibration/ROC/distributions |
| Quality-30 exploration | ARCHIVED_NOT_FOR_ROLLOUT | Đã chạy trước user clarification; cuối runner không expose option giảm gate |
| PAD data acquisition | BLOCKED_DATA | OULU/MSU cần EULA; official Replay/NUAA/CASIA access chưa xác minh; CelebA có training overlap/coverage gap |
| PAD evaluator/protocol | DONE_TOOLING_NOT_ACCURACY | Hash/crop/rights/leakage gates, 5 new tests, negative unauthorized manifest |
| Key/retention | DONE_SURVEY_AND_RUNBOOK | Rotation old-key/missing-key isolated tests; chưa KMS/purge rollout |
| Project DB rollout | NOT_EXECUTED_BY_DESIGN | New SQL file chưa apply vào DB dự án; existing schema/migration drift ghi rõ |
| Real Worker device | NOT_VERIFIED | Mock/API/HTTP/DB evidence khác actual camera/attacks |

Lỗi trung gian giữ nguyên logs: old runner schema drift; partial later migration vẫn thiếu feedbacks; initdb PostGIS socket race đã sửa bằng TCP readiness; AC-03 fixture thiếu wallet/service approval được bổ sung, không nới business gates; Worker expectation consent true cập nhật hẹp, giữ title changes có trước. Tests cuối là nguồn kết luận, không lấy failed attempt làm pass.

Cập nhật policy sau phản hồi user: supervised initial enrollment thay cho đề xuất-only; migration chỉ thêm kiểm trust, không tự duyệt mẫu cũ hoặc PAD. Kết quả cuối và exact logs ở EVIDENCE-INDEX/HANDOVER.

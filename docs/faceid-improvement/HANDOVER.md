# Handover — 06/12/2026

Đã hoàn tất các task khả thi và lưu evidence; PAD accuracy, real-device validation và project rollout chưa hoàn tất. Không commit/push/merge, không DB dự án hoặc vùng Object Detection. Audit cũ giữ nguyên như historical snapshot.

Bắt đầu đọc MASTER-PLAN, SUPERVISED-ENROLLMENT, DATASET-AND-MODEL-DECISION, PAD-DATA-AND-COLLECTION và checkpoint.json. Runtime FaceCoreService DI hiện chọn SupervisedFaceCoreService; pending template không có authority. Existing base-engine tests không được nhầm với supervised runtime; dùng suite mới `supervised.integration.js` cho policy hiện tại.

## Chạy lại

- `node server/test/face/run-reliability-isolated.cjs`: tự tạo container PostGIS riêng, current Prisma schema + unchanged custom Face invariant fragments + supervised SQL; verify diff/triggers,36 current-policy tests, tự cleanup. Không đọc project URL, không chứng minh migration-history của project đã deploy.
- Backend selected Jest: xem EVIDENCE-INDEX commands/logs (225 cases).
- Worker Jest selected Face/API/order/clock (85 cases khi gồm supervised flow); Admin Vitest panel+quality (8).
- Python Face discovery có local FACE_TEST_MODEL_DIR:72 cases; PAD discovery35 cases. Đây là phần mềm/mocks/synthetic smoke, không accuracy.
- `ai-service/.venv/bin/python ai-service/eval/face_reliability.py --att-archive <private-cache archive> --model-dir ai-service/weights --out <new-output-dir>`; FEI thêm `--fei-provenance docs/faceid-improvement/evidence/fei-download.json`. Output phải mới, không overwrite; default policy runtime60/.60.
- PAD: `pad_reliability.py --manifest <authorized.json> --media-root <private-root> --model-dir ai-service/weights --pad-model <pinned-MN3.onnx> --crop-mode experimental --out <new-output-dir>`. Template chưa authorized nên phải bị chặn. Không activate service hoặc approve registry.

## Tiếp theo bắt buộc trước vận hành

1. Review/apply supervised SQL vào môi trường dự án qua quy trình deployment riêng; chưa chạy ở đây. Reconcile existing schema/migration drift (feedbacks) trước deploy, không bypass bằng db push.
2. Tổ chức supervision thật cho enrollment đầu: Admin chứng kiến đúng lượt, giấy tờ, session/version và consent. Mẫu cũ không tự trusted; nếu cửa sổ15 phút hết, worker withdraw/re-enroll có giám sát.
3. Xin dataset grant/EULA hoặc duyệt consent-based PAD collection protocol; không có thủ tục nào được tự ký/gửi thay user.
4. Chạy PAD/in-domain device study đúng pipeline và approval review; không lấy ORL/FEI thấp FNMR làm bằng chứng chống spoof hoặc cải thiện paper26,84%.
5. Key custody/retention/backup deletion và real Worker camera/offline/kill/401 QA còn cần bằng chứng.

## Lịch sử có ý nghĩa

Có một exploratory quality30 run trước user clarification; nằm riêng `fei-quality-ablation`, không production, không chọn gate/threshold, option đã bỏ. Baseline cuối duy nhất cho kết luận chính là `att-baseline-final` và `fei-baseline-final` với60/.60. Earlier failed runner/test logs giữ để minh bạch; latest passing logs mới là kết quả cuối. Protected Object Detection docs thay đổi đồng thời trong khi task chạy được liệt kê integrity; không phải file task này ghi và không bị reset.

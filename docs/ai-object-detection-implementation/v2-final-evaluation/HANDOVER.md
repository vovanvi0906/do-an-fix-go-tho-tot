# Handover — GPU V2 Final Evaluation & Customer App Preview (`RESEARCH_ONLY`)

## Trả lời 15 câu hỏi bàn giao bắt buộc

1. **GPU Export V2 hợp lệ, khớp checksum, không giả mạo metadata?**
   **Đạt một phần cần ghi rõ ngữ cảnh**: Archive `/home/vanvi/Downloads/fixgo-mc10-gpu-export-20261206T203036228690Z.zip` (`SHA-256: 8d7b1aea43555eee58c68965973bc2f8c41ae0c67dc739213426e9db96e46156`) vượt qua `testzip()` (`0` lỗi) và `104/104` file SHA-256 trên stream. `best.pt` (`2dc3ea18...`), `last.pt` (`7b9be40b...`), `results.csv` (`b9f96425...`), `args.yaml` (`9e1cb133...`) khớp byte-for-byte với `fixgo-v2-emergency-backup.zip` (`1b8242b9...`). `run/runtime.json` và `run/provenance.json` khớp schema V2 sau khi được phục hồi; `best.pt`/`last.pt` mang `epoch=-1, optimizerPresent=false` (trạng thái hoàn tất Ultralytics sau epoch 60).
2. **Đủ 60 epochs và best epoch nào được chọn?**
   **Có**: `60/60` epochs trong `22.16` phút (`1,329.44s`, Tesla T4). Best fitness tại **Epoch 40** (`mAP50=0.6225, mAP50-95=0.4075`); sau Epoch 40 có overfitting nhẹ khi train loss giảm nhưng `val/box_loss` tăng từ `1.306` lên `1.369`.
3. **Chất lượng V2 mạnh/yếu ở class nào?**
   - **Trên V2 Val (`227` ảnh, AP50)**: mạnh ở `ceiling_fan (0.9778)`, `blender (0.9138)`, `microwave (0.8742)`, `refrigerator (0.8449)`, `washing_machine (0.7670)`; yếu ở `faucet (0.1425)`, `air_conditioner (0.2717)`, `power_outlet (0.2884)`, `sink (0.4831)`. Nguyên nhân chính là vật thể nhỏ `<2%` diện tích (`recall=23.68%` so với `81.34%` vật thể lớn) và thiếu dữ liệu train `air_conditioner` (`72` ảnh).
   - **Trên V4 (`577` ảnh, `922` boxes, AP50)**: `toilet (0.7762)`, `blender (0.7369)`, `ceiling_fan (0.6732)`, `refrigerator (0.6609)`, `microwave (0.6159)`, nhưng `faucet (0.1522)`, `air_conditioner (0.1767)`, `power_outlet (0.1785)`, `sink (0.3964)` giữ ngưỡng thấp.
4. **So sánh V1, V2, CLIP hiện tại và Hybrid trên V2 Val có công bằng không?**
   **Có — với caveat minh bạch**: `0` ảnh và `0` group của V2 Val (`227` ảnh) nằm trong tập `train` của V1 (`150` trùng `V1 val`, `77` V1 chưa từng thấy). Vì V2 dùng V2 Val để early stopping/chọn ngưỡng `0.35`, độ tổng quát thực chất được kiểm chứng ở câu 5 trên Fresh Holdout V4.
5. **Fresh Holdout V4 (`577` ảnh) có được đánh giá duy nhất 1 lần sau Selection Lock không?**
   **Có**: [selection-lock-v2.json](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/selection-lock-v2.json) khóa trước khi mở V4 (`v4ModelInferencePerformedAtLock = false`). V4 chỉ được chạy một lần duy nhất dưới ledger `.detector-data/fresh-disclosure-ledger/disclosed-images.json` (một lần lỗi cấu trúc `export_dataset` trước khi đọc pixel được ghi nhận trung thực).
6. **Model/pipeline nào thắng trên tiêu chí mô hình và tiêu chí nghiệp vụ?**
   - Về **Top-1 Target (10 class)**: `YOLO_V1 @ 0.35` (`75.39%` V4) và `YOLO_V2 @ 0.35` (`68.50%` V4) đều vượt rất xa `CLIP select` (`20.28%`) và `CLIP Top-3` (`33.07%`).
   - Về **độ sạch & an toàn OOD**: **`Hybrid_V2_0.35_10Strict`** thắng tuyệt đối (`OOD FPR = 2.90% [2/69]`, `False Suggestion Image Rate = 1.39%`), gấp đôi độ an toàn của `YOLO_V2` (`18.84%` OOD FPR, `8.32%` false sug) và gấp **6–12x** so với `YOLO_V1` (`33.33%` OOD FPR).
7. **Có đạt tất cả Acceptance Gates để bật thành detector chính không?**
   **KHÔNG (`acceptancePassed = false`)**. Cả 10 class chưa đạt đồng thời ngưỡng `P>=0.85, R>=0.80, mAP50>=0.85, mAP50-95>=0.60`; V2 standalone có `OOD FPR = 18.84% > 5%`.
8. **AI nhận diện được bao nhiêu class trong toàn bộ catalog FixGo?**
   `YOLO V2` nhận diện **`10 / 66` visual targets** (`119 / 693` active services trong DB), còn `CLIP ViT-B/32` hỗ trợ khớp prompt cho cả `66` visual targets (`70` active targets tổng cộng, `4` phi thị giác).
9. **Backend & DB dịch vụ đã hoạt động thật chưa (không bịa giá)?**
   **Rồi**: PostgreSQL read-only xác nhận `6` categories, `70` targets, `693` services; `diagnosis-resolver.js` luôn lấy 100% dịch vụ & giá từ DB sau khi người dùng xác nhận `targetId`.
10. **Customer App hiện tại đã an toàn để người dùng chụp ảnh tự test chưa?**
    **Đã an toàn**: `OBJECT_DETECTOR_ENABLED=false` mặc định giữ nguyên luồng CLIP + xác nhận thủ công + fallback đầy đủ 70 thiết bị; nếu muốn xem thử V2 bounding box chỉ bật biến `OBJECT_DETECTOR_EXPERIMENTAL_PREVIEW=true` trong môi trường dev theo hướng dẫn [CUSTOMER-APP-USER-TEST-GUIDE.md](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/CUSTOMER-APP-USER-TEST-GUIDE.md).
11. **Feature flag & rollback có hoạt động an toàn không?**
    **Có**: Khi không bật hoặc khi `NODE_ENV=production`, `EXPERIMENTAL` bị từ chối fail-closed tại `validate_manifest`; chỉ tắt `OBJECT_DETECTOR_ENABLED=false` và khởi động lại AI Service để rollback tức thì.
12. **Lỗi đóng gói Colab (`operating_metrics.py`, `epoch*.pt` bloat, `provenance/runtime`) đã sửa triệt để chưa?**
    **Đã sửa triệt để trong mã nguồn và kiểm chứng bằng regression test cô lập** trong `test_v2_kit_closure.py`, đồng thời build lại `fixgo-v2-gpu-kit-research.zip` (`02d10b08...`) và cập nhật hash trong `multiclass_v2_train_colab.ipynb`.
13. **Dung lượng ổ đĩa còn bao nhiêu?**
    Kiểm tra bằng `df -h .` sau khi hoàn tất. (Không giải nén 1.82 GB `epoch*.pt`).
14. **FaceID, PAD, DB, Payment hoặc Order Lifecycle có bị thay đổi không?**
    **KHÔNG**: Tuyệt đối không sửa bất kỳ file nào thuộc FaceID, PAD, payment, schema/migration hay order lifecycle.
15. **Người dùng cần làm gì tiếp theo?**
    - Thực hiện kiểm thử Customer App trên thiết bị theo [CUSTOMER-APP-USER-TEST-GUIDE.md](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/CUSTOMER-APP-USER-TEST-GUIDE.md).
    - Nếu muốn đạt release gate trong vòng train V3 tương lai: bổ sung ảnh `air_conditioner` (`hiện 72 ảnh train`), nâng độ phân giải/P2/crop cho `faucet`, `power_outlet`, `sink`, và giữ `Hybrid CLIP crop-verify` để kiểm soát `OOD FPR <= 5%`.

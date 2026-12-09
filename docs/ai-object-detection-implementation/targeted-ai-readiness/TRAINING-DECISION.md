# Training necessity — quyết định cho 70 targets

Quyết định dứt khoát hiện tại: chưa train. Không target nào có evidence buộc classification hoặc detection training. Không dùng thiếu mẫu làm bằng chứng cần train. Existing model chưa được chứng minh sufficient cho từng target dưới gate giữ nguyên.

Phân bố: {'NEED_REFERENCE_DATA': 28, 'SCENE_RECOGNITION': 12, 'NEED_MORE_EVIDENCE': 26, 'MANUAL_ONLY': 4}. Danh sách70 UUID, lý do, subtype, số mẫu và deficit trong TARGET-COVERAGE-MATRIX.md và evidence/target-decisions.json.

NEED_REFERENCE_DATA ưu tiên bổ sung reference được review, nhưng không giả định reference retrieval chắc chắn tốt hơn: thí nghiệm trước chọn fusion alpha text=1. NEED_MORE_EVIDENCE cần test mới đủ mẫu và adjudication. SCENE_RECOGNITION là bài toán12 context cần scope chủ động, không suy ra dịch vụ sửa chữa. MANUAL_ONLY giữ4 đối tượng phi thị giác.

NEED_CLASSIFICATION_TRAINING: không có class được chỉ định; trainingDataDeficit=null vì chưa có learning curve hoặc dataset thiết kế cho training. NEED_DETECTION_TRAINING: không có class được chỉ định; chưa chứng minh mất identity do localization. Không bịa số lượng training cần thiếu.

Nếu mở thực nghiệm training sau này, điều kiện là lỗi identity/subtype lặp lại trên dữ liệu mới đã adjudicate sau khi kiểm soát framing, hoặc lỗi localization được chứng minh bằng annotation vị trí. Phiên này không bắt đầu training và không chốt danh sách class dựa trên test nhỏ.

# Baseline đề tài do người dùng cung cấp trong phiên audit

Nguồn: câu trả lời người dùng ngày 16/12/2026. Người dùng xác nhận đây là đề tài của mình. Audit dùng làm **nguồn yêu cầu chính**, thay cho việc suy scope từ code. Chưa có bản phê duyệt có chữ ký, tiến độ hoặc mẫu trình bày KLTN; không phủ nhận nội dung người dùng đã xác nhận.

**Tên đề tài:** Xây dựng hệ thống phần mềm kết nối dịch vụ gia đình theo mô hình On-Demand tích hợp xử lý ảnh và AI.

## Các nội dung gốc được dùng đối chiếu

1. Hệ thống trung gian kết nối người cần thuê và thợ/người giúp việc theo thời gian thực. Khách chụp ảnh thiết bị hư hỏng/khu vực cần xử lý; AI phân tích và gợi ý danh mục sửa chữa. GPS quét/phát đơn cho người lao động phù hợp gần nhất. Người lao động xác thực khuôn mặt trước bắt đầu ca. Ảnh kết quả đối chiếu ảnh ban đầu để hỗ trợ nghiệm thu. Hoàn tất thanh toán thì tự tính/giữ phần trăm chiết khấu và **chuyển phần còn lại vào ví điện tử người lao động**.
2. Sản phẩm: Admin Dashboard quản lý danh mục, duyệt hồ sơ, cấu hình hoa hồng, quản lý dòng tiền, giải quyết tranh chấp; Customer Mobile tìm/đặt thợ, theo dõi vị trí, tải ảnh, thanh toán/đánh giá; Worker Mobile đăng ký, nhận/từ chối, check-in khuôn mặt, chụp ảnh nghiệm thu, thu nhập; Backend API + database/WebSocket **định vị/chat thời gian thực** và AI/Python.
3. Mục tiêu: nền tảng On-Demand cho giúp việc/làm vườn/điện nước/thiết bị; quản lý giao dịch/tự tính chi phí/khấu trừ hoa hồng; **nhận diện/phân loại dạng sự cố điện nước/hư hỏng thiết bị** từ ảnh, gợi ý dịch vụ và ước tính chi phí; Before–After validation nghiệm thu chất lượng; Face Verification trước nhận ca; đa nền tảng, worker điều hướng/tiến độ/**rút tiền**.
4. Kiến thức đầu vào: phân tích/thiết kế, client-server, REST và quan hệ; mobile/web; map/GPS/WebSocket; xử lý ảnh/CV/model hoặc API AI; backend/database. Các lựa chọn Flutter/RN, React/Vue, Node/Spring/ASP.NET, PostgreSQL/MySQL là **phương án công nghệ**, không bắt buộc triển khai tất cả.
5. Chuẩn đầu ra: Web Admin + hai ứng dụng mobile hoạt động mượt; đủ quy trình đặt → định vị/phân bổ → Face → ảnh nghiệm thu → thanh toán → hoa hồng; module nhận diện chính xác mặt và phân tích ảnh sự cố/nghiệm thu; bàn giao source, phân tích thiết kế, database/API docs, kết quả test.

Khả năng ứng dụng thương mại là mục tiêu ứng dụng được nêu, **không phải bằng chứng hệ thống đã production-ready**. “Chính xác”, “mượt mà” chưa có threshold/SLO; phải cụ thể hóa acceptance, không tự đặt Accuracy 100% hoặc latency 50 ms.

## Những điểm cần chốt bằng tiêu chí nghiệm thu

- Mức phân loại sự cố cụ thể và ground truth; target recognition không tự đáp ứng fault classification.
- BEFORE/AFTER hỗ trợ nghiệm thu đến mức nào, phương pháp/metric/ground truth và quyền quyết định cuối của khách.
- “Trước ca” là trước nhận đơn hay trước Start? Source hiện kiểm scoped proof trước Start, không daily gate online/accept. Cần làm rõ thuật ngữ, không ép schema/state mới trong audit.
- Yêu cầu chat thể hiện rõ ở sản phẩm backend; nếu muốn bỏ cần điều chỉnh phạm vi được GVHD chấp thuận, không loại khỏi mẫu số ngay.
- Dòng tiền ròng vào ví người lao động khác direct-cash commission wallet hiện tại. Không coi đổi mô hình là đã đáp ứng chỉ vì có Payment/Wallet tables.
- Wallet “điện tử” là ledger nội bộ/sandbox hay sản phẩm tài chính thương mại? Audit không tự mở phạm vi pháp lý/tích hợp tiền thật; yêu cầu cốt lõi là luồng kế toán đúng đặc tả.
- Phát sinh báo giá, voucher, ngân hàng versioning, support center, feedback, PAD nâng cao, AI labeling/labs chưa được gọi tên rõ trong đề tài; phân loại yêu cầu phát sinh/hỗ trợ, không tự biến thành bắt buộc gốc.

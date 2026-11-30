// Safety first. Support tickets are NOT an emergency channel; 113/114/115 are Vietnam's public emergency numbers.
export const EMERGENCY_NOTICE =
  'Nếu đang gặp nguy hiểm tức thời: rời khỏi khu vực nếu có thể và gọi 113 (Công an), 114 (Cứu nạn, cứu hộ) hoặc 115 (Cấp cứu). Yêu cầu hỗ trợ trong ứng dụng không phải kênh khẩn cấp và không được phản hồi tức thời.';

export const FAQ_SAFETY = [
  { id: 'safe-env', topic: 'SAFETY', question: 'Tôi gặp môi trường làm việc không an toàn?',
    answer: 'Không tiếp tục công việc khi có nguy cơ (điện hở, khí gas, kết cấu không an toàn…). Rời khỏi khu vực nguy hiểm, báo cho khách hàng, sau đó gửi yêu cầu loại "An toàn khi làm việc" kèm mã đơn.',
    keywords: ['nguy hiem', 'khong an toan', 'dien ho', 'gas'], ticketCategory: 'SAFETY' },
  { id: 'safe-threat', topic: 'SAFETY', question: 'Khách hàng có hành vi đe dọa?',
    answer: 'Ưu tiên an toàn của bạn: giữ khoảng cách, rời khỏi địa điểm và gọi 113 nếu bị đe dọa trực tiếp. Khi đã an toàn, gửi yêu cầu loại "An toàn khi làm việc" kèm mã đơn và mô tả sự việc.',
    keywords: ['de doa', 'hanh hung', 'quay roi'], ticketCategory: 'SAFETY' },
  { id: 'safe-dispute', topic: 'SAFETY', question: 'Tôi gặp tranh chấp tại địa điểm làm việc?',
    answer: 'Giữ bình tĩnh, không xô xát. Ghi lại thông tin và chụp ảnh hiện trường nếu phù hợp, rồi gửi yêu cầu loại "Tranh chấp" kèm mã đơn. Hệ thống không tự động giải quyết tranh chấp; quản trị viên sẽ xem xét.',
    keywords: ['tranh chap', 'cai nhau', 'bat dong'], ticketCategory: 'DISPUTE' },
  { id: 'safe-skill', topic: 'SAFETY', question: 'Tôi phát hiện công việc vượt quá khả năng chuyên môn?',
    answer: 'Không thực hiện hạng mục vượt quá chuyên môn hoặc thiếu thiết bị an toàn. Giải thích với khách hàng và gửi yêu cầu loại "Công việc và đơn hàng" kèm mã đơn để được hướng dẫn.',
    keywords: ['qua kha nang', 'chuyen mon', 'khong biet sua'], ticketCategory: 'ORDER' },
  { id: 'safe-incident', topic: 'SAFETY', question: 'Tôi cần báo cáo sự cố nghiêm trọng?',
    answer: `${EMERGENCY_NOTICE} Sau khi đã an toàn, gửi yêu cầu loại "An toàn khi làm việc" để FixGo ghi nhận và xử lý.`,
    keywords: ['su co', 'tai nan', 'bi thuong', 'nghiem trong'], ticketCategory: 'SAFETY' },
];

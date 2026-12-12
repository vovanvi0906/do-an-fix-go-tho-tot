import { apiClient } from './apiClient';

export const ACTIVE_WORKER_STATUSES = [
  'MATCHED', 'ASSIGNED', 'WORKER_EN_ROUTE', 'WORKER_ARRIVING', 'ARRIVED',
  'IN_PROGRESS', 'AWAITING_ACCEPTANCE', 'AWAITING_CONFIRMATION', 'AWAITING_PAYMENT', 'DISPUTED',
];

export function readOrder(snapshot) {
  if (!snapshot || typeof snapshot.id !== 'string' || typeof snapshot.status !== 'string') {
    throw new Error('Dữ liệu đơn hàng không hợp lệ');
  }
  return snapshot;
}

export const orderService = {
  async getCurrentWorkerOrder() {
    const snapshot = await apiClient.get('/orders/worker/current');
    if (snapshot === null || snapshot === '') return null;
    const order = readOrder(snapshot);
    return ACTIVE_WORKER_STATUSES.includes(order.status) ? order : null;
  },
  /**
   * 1. Chẩn đoán sự cố qua AI (POST /orders/diagnose)
   * @param {Object} payload - { imageUrl, description }
   */
  async diagnose(payload) {
    console.log('🤖 [OrderService] Gọi AI chẩn đoán sự cố:', payload);
    return apiClient.post('/orders/diagnose', payload);
  },

  /**
   * Lấy danh mục dịch vụ phục vụ chọn thủ công (GET /service-categories)
   */
  async getCategories() {
    return apiClient.get('/service-categories').catch(() => []);
  },

  /**
   * 2. Tạo đơn dịch vụ mới sau khi khách xác nhận (POST /orders)
   * @param {Object} payload - { categoryId, serviceId, lat, lng, addressText, note, estimatedPrice, scheduledAt }
   */
  async createOrder(payload) {
    console.log('🚀 [OrderService] Gọi API tạo đơn hàng mới:', payload);
    return apiClient.post('/orders', payload);
  },

  /**
   * 3. Lấy thông tin chi tiết đơn hàng (GET /orders/:id)
   */
  async getOrderById(orderId) {
    return readOrder(await apiClient.get(`/orders/${encodeURIComponent(orderId)}`));
  },

  /**
   * 4. Lấy danh sách đơn hàng của user (GET /orders)
   */
  async getMyOrders(params = {}) {
    return apiClient.get('/orders', { params });
  },

  /**
   * 5. Hủy đơn hàng (PATCH /orders/:id/cancel)
   */
  async cancelOrder(orderId, reason = 'Hủy theo yêu cầu', expectedCancellationFee) {
    return apiClient.patch(`/orders/${encodeURIComponent(orderId)}/cancel`, { reason, ...(expectedCancellationFee == null ? {} : { expectedCancellationFee }) });
  },

  /**
   * 6. Thợ nhận đơn (POST /orders/:id/accept)
   */
  async acceptOrder(orderId) {
    return apiClient.post(`/orders/${orderId}/accept`);
  },

  /**
   * 7. Upload ảnh BEFORE / AFTER (POST /orders/:id/images)
   */
  async uploadBeforeMedia(orderId, uri, signal) {
    const body = new FormData();
    if (uri.startsWith('blob:') || uri.startsWith('data:'))
      body.append('image', await (await fetch(uri)).blob(), 'before.jpg');
    else if (/^(file|content):/.test(uri))
      body.append('image', { uri, name: 'before.jpg', type: 'image/jpeg' });
    else throw new Error('LOCAL_CAPTURE_REQUIRED');
    return apiClient.post(`/orders/${encodeURIComponent(orderId)}/before-media`, body,
      { signal, timeout: 30000, headers: { 'Content-Type': 'multipart/form-data' } });
  },
  async uploadAfterMedia(orderId, uri, signal) {
    const body = new FormData();
    if (uri.startsWith('blob:') || uri.startsWith('data:'))
      body.append('image', await (await fetch(uri)).blob(), 'after.jpg');
    else if (/^(file|content):/.test(uri))
      body.append('image', { uri, name: 'after.jpg', type: 'image/jpeg' });
    else throw new Error('LOCAL_CAPTURE_REQUIRED');
    return apiClient.post(`/orders/${encodeURIComponent(orderId)}/after-media`, body,
      { signal, timeout: 30000, headers: { 'Content-Type': 'multipart/form-data' } });
  },
  async uploadImage(orderId, payload, signal) {
    return apiClient.post(`/orders/${orderId}/images`, payload, { signal });
  },

  /**
   * 8. AI nghiệm thu so sánh before/after (POST /orders/:id/verify-completion)
   */
  async verifyCompletion(orderId) {
    return apiClient.post(`/orders/${orderId}/verify-completion`);
  },

  /**
   * 9. Khách nghiệm thu hoàn thành (POST /orders/:id/accept-completion)
   */
  async acceptCompletion(orderId) {
    return apiClient.post(`/orders/${orderId}/accept-completion`);
  },

  /**
   * 10. Khách khiếu nại (POST /orders/:id/dispute)
   */
  async disputeOrder(orderId, payload) {
    return apiClient.post(`/orders/${orderId}/dispute`, payload);
  },

  /**
   * 11. Thanh toán đơn hàng (POST /orders/:id/pay)
   */
  async payOrder(orderId, method) {
    return apiClient.post(`/orders/${orderId}/pay`, { method });
  },

  /**
   * 12. Đánh giá thợ (POST /orders/:id/review)
   */
  async reviewOrder(orderId, payload) {
    return apiClient.post(`/orders/${orderId}/review`, payload);
  },

  /**
   * 13. Điều chỉnh chi phí phát sinh ngoài báo giá (PATCH /orders/:id/adjust-price)
   * @param {string} orderId
   * @param {Object} payload - { additionalPrice, reason, action: 'PROPOSE' | 'ACCEPT' | 'REJECT', note }
   */
  async adjustPrice(orderId, payload) {
    return apiClient.patch(`/orders/${orderId}/adjust-price`, payload);
  },

  /**
   * 14. Đặt lại lịch hẹn khi mở rộng không tìm thấy thợ (PATCH /orders/:id/schedule)
   * @param {string} orderId
   * @param {Object} payload - { scheduledAt }
   */
  async scheduleOrder(orderId, payload) {
    return apiClient.patch(`/orders/${orderId}/schedule`, payload);
  },
};


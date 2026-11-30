import { apiClient } from '../../../services/api/apiClient';

const base = '/support/tickets';
const id = (value) => encodeURIComponent(value);

function attachmentPart(file, index) {
  const ext = file.mimeType === 'image/png' ? 'png' : file.mimeType === 'image/webp' ? 'webp' : 'jpg';
  return { uri: file.uri, name: file.fileName || `anh-${index + 1}.${ext}`, type: file.mimeType };
}

async function appendAttachment(form, file, index) {
  if (file.uri.startsWith('blob:') || file.uri.startsWith('data:')) {
    const part = attachmentPart(file, index);
    form.append('attachments', await (await fetch(file.uri)).blob(), part.name);
  } else {
    form.append('attachments', attachmentPart(file, index));
  }
}

export const supportService = {
  // Multipart when there are images, JSON otherwise. requesterId is never sent.
  async createTicket(payload, attachments = [], onProgress) {
    if (!attachments.length) return apiClient.post(base, payload, { timeout: 20000 });
    const form = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value != null && value !== '') form.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
    });
    for (const [index, file] of attachments.entries()) await appendAttachment(form, file, index);
    return apiClient.post(base, form, {
      timeout: 60000,
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => e.total && onProgress?.(Math.min(1, e.loaded / e.total)),
    });
  },
  listTickets({ status = 'ALL', page = 1, limit = 10 } = {}) {
    return apiClient.get(base, { params: { status, page, limit } });
  },
  getTicket: (ticketId) => apiClient.get(`${base}/${id(ticketId)}`),
  listMessages: (ticketId, after) => apiClient.get(`${base}/${id(ticketId)}/messages`, { params: after ? { after } : {} }),
  addMessage: (ticketId, body, clientRequestId) => apiClient.post(`${base}/${id(ticketId)}/messages`, { body, clientRequestId }),
  markRead: (ticketId) => apiClient.post(`${base}/${id(ticketId)}/read`),
  closeTicket: (ticketId) => apiClient.post(`${base}/${id(ticketId)}/close`),
  listMyOrders: () => apiClient.get('/orders', { params: { page: 1, limit: 20 } }),
  getOrder: (orderId) => apiClient.get(`/orders/${id(orderId)}`),
};

import { apiClient } from '../../../services/api/apiClient';
import { validBookingCoordinates } from '../../booking/services/bookingLocation';

export function addressText(address) {
  return [address?.street, address?.ward, address?.district, address?.city].filter(Boolean).join(', ');
}

export const customerAddressService = {
  async getDefault() {
    const response = await apiClient.get('/customers/me/addresses');
    const addresses = Array.isArray(response) ? response : response?.data;
    if (!Array.isArray(addresses)) throw new Error('Chưa tải được địa chỉ mặc định.');
    return addresses.find((address) => address.isDefault) || null;
  },
  async saveDefault(existing, point) {
    if (!point?.addressText?.trim() || !validBookingCoordinates(point?.lat, point?.lng))
      throw new Error('Vui lòng nhập địa chỉ và xác nhận điểm trên bản đồ.');
    const body = {
      title: existing?.title || 'Địa chỉ mặc định',
      street: point.addressText.trim(), ward: '', district: '', city: '',
      latitude: point.lat, longitude: point.lng, isDefault: true,
    };
    const response = existing?.id
      ? await apiClient.patch(`/customers/me/addresses/${encodeURIComponent(existing.id)}`, body)
      : await apiClient.post('/customers/me/addresses', body);
    const saved = response?.data || response;
    if (!saved?.id || !saved.isDefault) throw new Error('Máy chủ chưa xác nhận địa chỉ mặc định. Vui lòng tải lại.');
    return saved;
  },
};

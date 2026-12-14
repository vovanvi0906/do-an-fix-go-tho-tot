import { distanceBetween } from '../../orders/hooks/travelGeometry';
import * as Location from 'expo-location';
import { apiClient } from '../../../services/api/apiClient';
const valid = (lat, lng) =>
  Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180;
const cancelled = (signal) => {
  if (signal?.aborted)
    throw Object.assign(new Error('Đã hủy tìm địa chỉ.'), { code: 'ERR_CANCELED' });
};
export const providerMissing = (error) =>
  error?.code === 'GEOCODING_NOT_CONFIGURED' ||
  error?.response?.data?.code === 'GEOCODING_NOT_CONFIGURED';
const unwrap = (response) => response?.data || response;
const resultsData = (response) => {
  const data = unwrap(response);
  if (!data || !Array.isArray(data.results))
    throw new Error('Dịch vụ chưa trả danh sách địa chỉ hợp lệ. Hãy thử lại.');
  return data;
};

export async function searchBookingAddresses(text, focus, signal) {
  cancelled(signal);
  const body = { text: text.trim() };
  if (body.text.length < 3) throw new Error('Nhập ít nhất 3 ký tự để tìm địa chỉ.');
  if (valid(focus?.lat, focus?.lng)) {
    body.lat = focus.lat;
    body.lng = focus.lng;
  }
  try {
    return resultsData(await apiClient.post('/maps/search', body, { signal, timeout: 10000 }));
  } catch (error) {
    cancelled(signal);
    if (!providerMissing(error)) throw error;
    // A labelled OS fallback remains usable until a VIETMAP key is configured.
    let rows, timer;
    try {
      rows = await Promise.race([
        Location.geocodeAsync(body.text),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('TIMEOUT')), 8000);
        }),
      ]);
    } catch {
      throw new Error(
        'Chưa tra được địa chỉ bằng dịch vụ thiết bị. Thêm phường / khu vực và thành phố, hoặc chọn ghim thủ công.',
      );
    } finally {
      clearTimeout(timer);
    }
    cancelled(signal);
    if (!Array.isArray(rows))
      throw new Error('Chưa nhận được kết quả địa chỉ từ thiết bị. Hãy thử lại.');
    return {
      provider: 'device',
      attribution: 'Dịch vụ địa chỉ của thiết bị',
      results: rows
        .filter((row) => valid(row.latitude, row.longitude))
        .slice(0, 5)
        .map((row, index) => ({
          referenceId: `device:${index}`,
          label: body.text,
          lat: row.latitude,
          lng: row.longitude,
          houseNumberMatched: null,
          unverified: true,
          distanceMeters: valid(focus?.lat, focus?.lng)
            ? Math.round(
                distanceBetween(
                  { latitude: focus.lat, longitude: focus.lng },
                  { latitude: row.latitude, longitude: row.longitude },
                ),
              )
            : null,
        }))
        .sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0)),
    };
  }
}
export async function resolveBookingAddress(result, signal) {
  cancelled(signal);
  if (result?.unverified && valid(result.lat, result.lng)) return { ...result, provider: 'device' };
  if (!result?.referenceId) throw new Error('Địa chỉ chưa có tọa độ. Hãy tìm lại.');
  const place = unwrap(
    await apiClient.post(
      '/maps/place',
      { referenceId: result.referenceId },
      { signal, timeout: 10000 },
    ),
  );
  cancelled(signal);
  if (!valid(place?.lat, place?.lng))
    throw new Error('Dịch vụ chưa trả tọa độ hợp lệ. Hãy chọn kết quả khác.');
  return { ...place, houseNumberMatched: result.houseNumberMatched };
}
export async function reverseBookingAddress(point, signal) {
  cancelled(signal);
  if (!valid(point?.lat, point?.lng)) throw new Error('Tọa độ tra địa chỉ không hợp lệ.');
  const data = resultsData(
    await apiClient.post(
      '/maps/reverse',
      { lat: point.lat, lng: point.lng },
      { signal, timeout: 10000 },
    ),
  );
  cancelled(signal);
  return data;
}

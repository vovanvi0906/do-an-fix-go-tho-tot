import { freshBookingLocation } from './freshBookingLocation';
import * as Location from 'expo-location';

export function validBookingCoordinates(lat, lng) {
  return (
    Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180
  );
}

export async function resolveBookingLocation({ details = false, signal } = {}) {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    const error = new Error(
      permission.canAskAgain === false
        ? 'Quyền vị trí đang bị chặn. Mở cài đặt để cho phép vị trí chính xác, hoặc chọn ghim thủ công.'
        : 'Vui lòng cho phép truy cập vị trí hoặc chọn vị trí trên bản đồ.',
    );
    error.code = permission.canAskAgain === false ? 'PERMISSION_BLOCKED' : 'PERMISSION_DENIED';
    throw error;
  }
  if (Location.hasServicesEnabledAsync && !(await Location.hasServicesEnabledAsync())) {
    const error = new Error(
      'Dịch vụ vị trí đang tắt. Hãy bật GPS trên điện thoại hoặc chọn ghim thủ công.',
    );
    error.code = 'GPS_DISABLED';
    throw error;
  }
  if (signal?.aborted)
    throw Object.assign(new Error('Đã hủy lấy vị trí.'), { code: 'LOCATION_CANCELLED' });
  const position = await freshBookingLocation(signal);
  const { latitude: lat, longitude: lng, accuracy } = position.coords;
  return details
    ? { lat, lng, source: 'gps', accuracy, capturedAt: position.timestamp }
    : { lat, lng };
}

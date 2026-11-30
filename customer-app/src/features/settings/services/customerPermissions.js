import { Linking, Platform } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';

export function formatPermissionStatus(permission) {
  if (!permission) return { label: 'Chưa xác định', granted: false };
  if (permission.granted || permission.status === 'granted') {
    return { label: 'Đã cấp quyền', granted: true };
  }
  if (permission.canAskAgain === false || permission.status === 'denied') {
    return { label: 'Bị từ chối', granted: false };
  }
  return { label: 'Chưa cấp quyền', granted: false };
}

export async function readCustomerPermissions() {
  let location = null;
  let gpsEnabled = null;
  let media = null;

  try {
    location = await Location.getForegroundPermissionsAsync();
  } catch {
    location = null;
  }
  try {
    gpsEnabled = await Location.hasServicesEnabledAsync();
  } catch {
    gpsEnabled = null;
  }
  try {
    media = await ImagePicker.getMediaLibraryPermissionsAsync();
  } catch {
    media = null;
  }

  return { location, gpsEnabled, media };
}

export async function requestOrOpenPermission(type) {
  if (Platform.OS === 'web') {
    throw new Error('Vui lòng cấp quyền trực tiếp trong cài đặt trình duyệt.');
  }
  const reader =
    type === 'location'
      ? Location.getForegroundPermissionsAsync
      : ImagePicker.getMediaLibraryPermissionsAsync;
  const requester =
    type === 'location'
      ? Location.requestForegroundPermissionsAsync
      : ImagePicker.requestMediaLibraryPermissionsAsync;

  const current = await reader();
  if (current?.granted || current?.canAskAgain === false) {
    await Linking.openSettings();
    return;
  }
  await requester();
}

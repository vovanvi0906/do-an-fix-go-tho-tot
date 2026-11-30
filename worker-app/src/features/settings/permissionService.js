import { Linking, Platform } from 'react-native';
import * as Location from 'expo-location';
import { Camera } from 'expo-camera';
import * as Notifications from 'expo-notifications';

const adapters = {
  location: [Location.getForegroundPermissionsAsync, Location.requestForegroundPermissionsAsync],
  camera: [Camera.getCameraPermissionsAsync, Camera.requestCameraPermissionsAsync],
  notification: [Notifications.getPermissionsAsync, Notifications.requestPermissionsAsync],
};
export function permissionLabel(permission) {
  if (!permission) return 'Không thể xác định';
  if (permission.granted || permission.status === 'granted' || permission.ios?.status === 3) return 'Đã cấp quyền';
  if (permission.canAskAgain === false) return 'Bị từ chối · Cấp quyền trong cài đặt';
  if (permission.status === 'denied') return 'Bị từ chối';
  return 'Chưa cấp quyền';
}
export async function readPermissions() {
  const entries = await Promise.all(Object.entries(adapters).map(async ([key, [read]]) => {
    try { return [key, Platform.OS === 'web' && key === 'notification' ? null : await read()]; }
    catch { return [key, null]; }
  }));
  let gps = null;
  try { gps = await Location.hasServicesEnabledAsync(); } catch { /* unknown */ }
  return { ...Object.fromEntries(entries), gps };
}
export async function managePermission(type) {
  if (Platform.OS === 'web') {
    throw new Error('Hãy quản lý quyền trong cài đặt trang web của trình duyệt.');
  }
  const [read, request] = adapters[type];
  const current = await read();
  if (current.granted || current.status === 'granted' || current.canAskAgain === false || current.ios?.status === 3) {
    await Linking.openSettings();
  } else {
    if (type === 'notification' && Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Thông báo', importance: Notifications.AndroidImportance.DEFAULT });
    }
    await request();
  }
}

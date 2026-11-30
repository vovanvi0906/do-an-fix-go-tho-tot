import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { apiClient } from '../../services/api/apiClient';
import { tokenStorage } from '../../services/storage/tokenStorage';
import { socketService } from '../../services/socket/socketService';

export const AVAILABILITY_TASK = 'fixgo-worker-availability';
const KEY = 'FIXGO_BACKGROUND_AVAILABILITY';
// Older installed development clients can still open the app before the native rebuild.
let TaskManager = null;
try { TaskManager = require('expo-task-manager'); } catch { /* Native update required. */ }
let lifecycle = Promise.resolve();
const serialize = work => {
  const next = lifecycle.catch(() => {}).then(work);
  lifecycle = next;
  return next;
};

export async function availabilityPreference() {
  try { return JSON.parse(await AsyncStorage.getItem(KEY)); } catch { return null; }
}

async function stopTracking() {
  await AsyncStorage.removeItem(KEY);
  if (Platform.OS !== 'web' && TaskManager && await Location.hasStartedLocationUpdatesAsync(AVAILABILITY_TASK)) {
    await Location.stopLocationUpdatesAsync(AVAILABILITY_TASK);
  }
}

export const stopBackgroundAvailability = () => serialize(stopTracking);

export async function prepareBackgroundAvailability() {
  if (Platform.OS === 'web') return;
  if (!TaskManager || !await TaskManager.isAvailableAsync()) {
    throw new Error('Cần cập nhật bản app thợ để bật nhận đơn khi chạy nền.');
  }
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== 'granted') throw new Error('Cần quyền vị trí để bật nhận đơn.');
  const background = await Location.requestBackgroundPermissionsAsync();
  if (background.status !== 'granted') {
    throw new Error('Chọn “Luôn cho phép” trong quyền vị trí để tiếp tục nhận đơn khi dùng ứng dụng khác.');
  }
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('worker-orders', { name: 'Công việc mới', importance: Notifications.AndroidImportance.HIGH, sound: 'default' });
    await Notifications.setNotificationChannelAsync('worker-orders-silent', { name: 'Công việc mới (im lặng)', importance: Notifications.AndroidImportance.HIGH, sound: null, enableVibrate: false });
  }
  const notifications = await Notifications.getPermissionsAsync();
  if (!notifications.granted) await Notifications.requestPermissionsAsync();
}

export const startBackgroundAvailability = userId => serialize(async () => {
  if (Platform.OS === 'web' || !userId) return false;
  if (!TaskManager || !await TaskManager.isAvailableAsync()) return false;
  const user = await tokenStorage.getUser();
  if (user?.id !== userId || user?.role?.toUpperCase() !== 'WORKER') return false;
  const permission = await Location.getBackgroundPermissionsAsync();
  if (permission.status !== 'granted') return false;
  const previous = await availabilityPreference();
  const running = await Location.hasStartedLocationUpdatesAsync(AVAILABILITY_TASK);
  if (running && previous?.userId === userId) return true;
  const profile = await apiClient.get('/workers/me');
  if (!(profile?.data || profile)?.isOnline) return false;
  if (running) await stopTracking();
  const intent = { userId, version: `${Date.now()}-${Math.random()}` };
  await AsyncStorage.setItem(KEY, JSON.stringify(intent));
  try {
    await Location.startLocationUpdatesAsync(AVAILABILITY_TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 15000,
      distanceInterval: 0,
      deferredUpdatesInterval: 15000,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'FixGo · Đang bật nhận đơn',
        notificationBody: 'Đang cập nhật vị trí và chờ công việc mới. Mở FixGo để tắt nhận đơn.',
        notificationColor: '#087F68',
        killServiceOnDestroy: false,
      },
    });
    socketService.connect();
    return true;
  } catch (error) {
    await AsyncStorage.removeItem(KEY);
    throw error;
  }
});

export async function handleBackgroundLocations({ data, error }) {
  if (error || !data?.locations?.length) return;
  const intent = await availabilityPreference();
  if (!intent) return;
  const user = await tokenStorage.getUser();
  if (user?.id !== intent.userId || user?.role?.toUpperCase() !== 'WORKER') return;
  const location = data.locations[data.locations.length - 1];
  const lat = location?.coords?.latitude;
  const lng = location?.coords?.longitude;
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180) return;
  try {
    const result = await apiClient.patch('/workers/presence', { lat, lng });
    if ((result?.data || result)?.isOnline === false) {
      await serialize(async () => {
        // A late reply from an older session must not stop a newly enabled session.
        if ((await availabilityPreference())?.version === intent.version) await stopTracking();
      });
    } else socketService.connect();
  } catch { /* Temporary network loss preserves the worker's availability choice. */ }
}

// Must register at module scope for the OS's headless location callbacks.
if (TaskManager && !TaskManager.isTaskDefined(AVAILABILITY_TASK)) {
  TaskManager.defineTask(AVAILABILITY_TASK, handleBackgroundLocations);
}

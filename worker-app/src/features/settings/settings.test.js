import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, waitFor } from '@testing-library/react-native';
import { Vibration, AppState } from 'react-native';
import { Audio } from 'expo-av';
import { DEFAULT_SETTINGS, SETTINGS_KEY, useSettingsStore } from './settingsStore';
import { useIncomingOrderAlert } from './useIncomingOrderAlert';
import { permissionLabel } from './permissionService';
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));
jest.mock('expo-av', () => ({ Audio: { setAudioModeAsync: jest.fn(async () => {}), Sound: { createAsync: jest.fn() } } }));
jest.mock('expo-notifications', () => ({ getPermissionsAsync: jest.fn(), requestPermissionsAsync: jest.fn() }));
jest.mock('expo-location', () => ({ getForegroundPermissionsAsync: jest.fn(), requestForegroundPermissionsAsync: jest.fn(), hasServicesEnabledAsync: jest.fn() }));
jest.mock('expo-camera', () => ({ Camera: { getCameraPermissionsAsync: jest.fn(), requestCameraPermissionsAsync: jest.fn() } }));
beforeEach(() => {
  jest.clearAllMocks();
  useSettingsStore.setState({ settings: { ...DEFAULT_SETTINGS }, loading: false, saving: false, error: '' });
  AsyncStorage.setItem.mockResolvedValue(undefined);
  AppState.currentState = 'active';
  jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
  jest.spyOn(Vibration, 'cancel').mockImplementation(() => {});
});
test('restores only supported boolean device preferences', async () => {
  AsyncStorage.getItem.mockResolvedValue(JSON.stringify({ notificationSound: false, newOrderVibration: 'false', newOrderAlert: false }));
  await useSettingsStore.getState().load();
  expect(useSettingsStore.getState().settings).toEqual({ ...DEFAULT_SETTINGS, notificationSound: false });
  expect(AsyncStorage.getItem).toHaveBeenCalledWith(SETTINGS_KEY);
});
test('serializes rapid edits and rolls back failed writes', async () => {
  let rejectWrite;
  AsyncStorage.setItem.mockImplementationOnce(() => new Promise((_, reject) => { rejectWrite = reject; }));
  const pending = useSettingsStore.getState().update('notificationSound', false);
  await useSettingsStore.getState().update('newOrderVibration', false);
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
  rejectWrite(new Error('disk full'));
  await pending;
  expect(useSettingsStore.getState().settings).toEqual(DEFAULT_SETTINGS);
  expect(useSettingsStore.getState().error).toBeTruthy();
});
test('storage read failure is visible and prevents overwriting saved preferences', async () => {
  AsyncStorage.getItem.mockRejectedValueOnce(new Error('disk'));
  await useSettingsStore.getState().load();
  await useSettingsStore.getState().update('notificationSound', false);
  expect(useSettingsStore.getState().error).toBeTruthy();
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
});
test('muted feedback never plays or vibrates', () => {
  useSettingsStore.setState({ settings: { notificationSound: false, newOrderVibration: false } });
  renderHook(() => useIncomingOrderAlert('order-1', 'worker-a'));
  expect(Audio.Sound.createAsync).not.toHaveBeenCalled();
  expect(Vibration.vibrate).not.toHaveBeenCalled();
});
test('deduplicates offers and unloads audio when offer closes', async () => {
  const sound = { playAsync: jest.fn(async () => {}), unloadAsync: jest.fn(async () => {}) };
  Audio.Sound.createAsync.mockResolvedValue({ sound });
  const { rerender } = renderHook(({ id }) => useIncomingOrderAlert(id, 'worker-a'), { initialProps: { id: 'order-1' } });
  await waitFor(() => expect(sound.playAsync).toHaveBeenCalledTimes(1));
  rerender({ id: null });
  rerender({ id: 'order-1' });
  expect(Vibration.vibrate).toHaveBeenCalledTimes(1);
  expect(sound.unloadAsync).toHaveBeenCalled();
});
test('permission labels distinguish unknown, denied and blocked', () => {
  expect(permissionLabel(null)).toBe('Không thể xác định');
  expect(permissionLabel({ status: 'denied', canAskAgain: true })).toBe('Bị từ chối');
  expect(permissionLabel({ status: 'denied', canAskAgain: false })).toContain('cài đặt');
  expect(permissionLabel({ ios: { status: 3 } })).toBe('Đã cấp quyền');
});

test('permission readings fail independently and report GPS disabled', async () => {
  const Location = require('expo-location');
  const { Camera } = require('expo-camera');
  const Notifications = require('expo-notifications');
  const { readPermissions } = require('./permissionService');
  Location.hasServicesEnabledAsync.mockResolvedValue(false);
  Location.getForegroundPermissionsAsync.mockResolvedValue({ granted: true });
  Camera.getCameraPermissionsAsync.mockRejectedValue(new Error('camera unavailable'));
  Notifications.getPermissionsAsync.mockResolvedValue({ status: 'denied' });
  const result = await readPermissions();
  expect(result.location.granted).toBe(true);
  expect(result.camera).toBeNull();
  expect(result.gps).toBe(false);
});

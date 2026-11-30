import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { apiClient } from '../src/services/api/apiClient';
import { tokenStorage } from '../src/services/storage/tokenStorage';
import { socketService } from '../src/services/socket/socketService';
import { AVAILABILITY_TASK, prepareBackgroundAvailability, startBackgroundAvailability, stopBackgroundAvailability, availabilityPreference, handleBackgroundLocations } from '../src/features/availability/backgroundAvailability';

jest.mock('expo-task-manager', () => ({ isTaskDefined: jest.fn(() => false), defineTask: jest.fn(), isAvailableAsync: jest.fn(async () => true) }));
jest.mock('expo-location', () => ({ Accuracy: { Balanced: 3 }, requestForegroundPermissionsAsync: jest.fn(), requestBackgroundPermissionsAsync: jest.fn(), getBackgroundPermissionsAsync: jest.fn(), hasStartedLocationUpdatesAsync: jest.fn(), startLocationUpdatesAsync: jest.fn(), stopLocationUpdatesAsync: jest.fn() }));
jest.mock('expo-notifications', () => ({ setNotificationChannelAsync: jest.fn(), getPermissionsAsync: jest.fn(async () => ({ granted: true })), requestPermissionsAsync: jest.fn(), AndroidImportance: { HIGH: 4 } }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), patch: jest.fn() } }));
jest.mock('../src/services/storage/tokenStorage', () => ({ tokenStorage: { getUser: jest.fn() } }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: { connect: jest.fn() } }));
let storage;
beforeEach(() => {
  jest.clearAllMocks();
  storage = new Map();
  AsyncStorage.getItem.mockImplementation(async key => storage.get(key) || null);
  AsyncStorage.setItem.mockImplementation(async (key, value) => { storage.set(key, value); });
  AsyncStorage.removeItem.mockImplementation(async key => { storage.delete(key); });
  tokenStorage.getUser.mockResolvedValue({ id: 'worker-user', role: 'WORKER' });
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.requestBackgroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.getBackgroundPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Location.hasStartedLocationUpdatesAsync.mockResolvedValue(false);
  Location.startLocationUpdatesAsync.mockResolvedValue();
  apiClient.get.mockResolvedValue({ isOnline: true });
  apiClient.patch.mockResolvedValue({ status: 'ok', isOnline: true });
});
const location = { data: { locations: [{ coords: { latitude: 10.8, longitude: 106.7 } }] } };

it('defines a global headless task and starts native background tracking', async () => {
  // Task registration happens at module scope, independent of navigation.
  expect(typeof handleBackgroundLocations).toBe('function');
  await prepareBackgroundAvailability();
  await expect(startBackgroundAvailability('worker-user')).resolves.toBe(true);
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledWith(AVAILABILITY_TASK, expect.objectContaining({ timeInterval: 15000, pausesUpdatesAutomatically: false, foregroundService: expect.objectContaining({ killServiceOnDestroy: false, notificationTitle: 'FixGo · Đang bật nhận đơn' }) }));
  expect((await availabilityPreference()).userId).toBe('worker-user');
});
it('sends background GPS through HTTP and reconnects the order socket', async () => {
  await startBackgroundAvailability('worker-user');
  await handleBackgroundLocations(location);
  expect(apiClient.patch).toHaveBeenCalledWith('/workers/presence', { lat: 10.8, lng: 106.7 });
  expect(socketService.connect).toHaveBeenCalled();
});
it('preserves intent on a temporary network failure and never re-enables via a callback', async () => {
  await startBackgroundAvailability('worker-user');
  apiClient.patch.mockRejectedValue(new Error('offline'));
  await handleBackgroundLocations(location);
  expect((await availabilityPreference()).userId).toBe('worker-user');
  expect(Location.stopLocationUpdatesAsync).not.toHaveBeenCalled();
});
it('stops after an explicit off state and ignores late callbacks and other accounts', async () => {
  await startBackgroundAvailability('worker-user');
  Location.hasStartedLocationUpdatesAsync.mockResolvedValue(true);
  apiClient.patch.mockResolvedValue({ success: true, data: { isOnline: false, status: 'ignored' } });
  await handleBackgroundLocations(location);
  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledWith(AVAILABILITY_TASK);
  expect(await availabilityPreference()).toBeNull();
  apiClient.patch.mockClear();
  await handleBackgroundLocations(location);
  expect(apiClient.patch).not.toHaveBeenCalled();
  await startBackgroundAvailability('worker-user');
  tokenStorage.getUser.mockResolvedValue({ id: 'other-user', role: 'WORKER' });
  await handleBackgroundLocations(location);
  expect(apiClient.patch).not.toHaveBeenCalled();
});
it('does not start if background permission is refused or the worker is offline', async () => {
  Location.requestBackgroundPermissionsAsync.mockResolvedValue({ status: 'denied' });
  await expect(prepareBackgroundAvailability()).rejects.toThrow('Luôn cho phép');
  apiClient.get.mockResolvedValue({ isOnline: false });
  await expect(startBackgroundAvailability('worker-user')).resolves.toBe(false);
  expect(Location.startLocationUpdatesAsync).not.toHaveBeenCalled();
});
it('explicit stop clears intent even before a late task runs', async () => {
  await startBackgroundAvailability('worker-user');
  Location.hasStartedLocationUpdatesAsync.mockResolvedValue(true);
  await stopBackgroundAvailability();
  await handleBackgroundLocations(location);
  expect(apiClient.patch).not.toHaveBeenCalled();
});

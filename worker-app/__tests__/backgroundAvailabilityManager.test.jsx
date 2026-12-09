import { availabilityChange } from '../src/features/availability/availabilityChange';
import React from 'react';
import { AppState } from 'react-native';
import { render, waitFor, act } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { WorkerBackgroundAvailability } from '../src/features/availability/WorkerBackgroundAvailability';
import { availabilityPreference, startBackgroundAvailability, stopBackgroundAvailability } from '../src/features/availability/backgroundAvailability';
import { apiClient } from '../src/services/api/apiClient';
import { socketService } from '../src/services/socket/socketService';
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('expo-notifications', () => ({ scheduleNotificationAsync: jest.fn(async () => 'notification'), addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })) }));
jest.mock('../src/features/availability/backgroundAvailability', () => ({ availabilityPreference: jest.fn(), startBackgroundAvailability: jest.fn(), stopBackgroundAvailability: jest.fn() }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn() } }));
jest.mock('../src/services/socket/socketService', () => ({ socketService: { on: jest.fn(), off: jest.fn() } }));
jest.mock('../src/features/settings/settingsStore', () => ({ useSettingsStore: { getState: () => ({ settings: { notificationSound: true } }) } }));
let stateHandler;
beforeEach(() => {
  jest.clearAllMocks();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, cb) => { stateHandler = cb; return { remove: jest.fn() }; });
  apiClient.get.mockResolvedValue({ isOnline: true });
  startBackgroundAvailability.mockResolvedValue(true);
  availabilityPreference.mockResolvedValue({ userId: 'user' });
});
afterEach(() => jest.restoreAllMocks());

it('restores enabled background tracking and never stops it on app background or screen unmount', async () => {
  const ui = render(<WorkerBackgroundAvailability userId="user" />);
  await waitFor(() => expect(startBackgroundAvailability).toHaveBeenCalledWith('user'));
  act(() => { AppState.currentState = 'background'; stateHandler('background'); });
  expect(stopBackgroundAvailability).not.toHaveBeenCalled();
  ui.unmount();
  expect(stopBackgroundAvailability).not.toHaveBeenCalled();
});

it('notifies once for background offers and opens the worker dashboard', async () => {
  render(<WorkerBackgroundAvailability userId="user" />);
  await waitFor(() => expect(startBackgroundAvailability).toHaveBeenCalled());
  AppState.currentState = 'background';
  const incoming = socketService.on.mock.calls.find(([event]) => event === 'order.new')[1];
  await act(async () => { await incoming({ orderId: 'offer' }); await incoming({ orderId: 'offer' }); });
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({ content: expect.objectContaining({ data: { kind: 'worker-order', orderId: 'offer' } }) }));
  const response = Notifications.addNotificationResponseReceivedListener.mock.calls[0][0];
  response({ notification: { request: { content: { data: { kind: 'worker-order' } } } } });
  expect(mockPush).toHaveBeenCalledWith('/(worker)/(tabs)');
});

it('ignores an offline restore response that predates a manual availability change', async () => {
  let resolve;
  apiClient.get.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  render(<WorkerBackgroundAvailability userId="user" />);
  availabilityChange.begin();
  availabilityChange.end();
  await act(async () => resolve({ isOnline: false }));
  expect(stopBackgroundAvailability).not.toHaveBeenCalled();
  expect(startBackgroundAvailability).not.toHaveBeenCalled();
});

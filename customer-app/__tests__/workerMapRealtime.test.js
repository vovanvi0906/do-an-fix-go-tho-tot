import React from 'react';
import { act, render, waitFor } from '@testing-library/react-native';

const mockListeners = new Map();
const mockGetNearbyWorkers = jest.fn();

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getLastKnownPositionAsync: jest.fn(async () => ({ coords: { latitude: 10.8, longitude: 106.7 } })),
  getCurrentPositionAsync: jest.fn(async () => ({ coords: { latitude: 10.8, longitude: 106.7 } })),
  Accuracy: { Balanced: 3 },
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));

jest.mock('../src/services/socket/socketService', () => ({
  socketService: {
    connect: jest.fn(),
    on: jest.fn((event, cb) => {
      if (!mockListeners.has(event)) mockListeners.set(event, new Set());
      mockListeners.get(event).add(cb);
    }),
    off: jest.fn((event, cb) => {
      mockListeners.get(event)?.delete(cb);
    }),
  },
}));

jest.mock('../src/services/api/apiClient', () => ({
  apiClient: {
    get: (...args) => mockGetNearbyWorkers(...args),
  },
}));

jest.mock('../src/components/RealLeafletMap', () => {
  const React = require('react');
  const { View } = require('react-native');
  return React.forwardRef((_props, _ref) => <View testID="mock-leaflet-map" />);
});

jest.mock('../src/features/home/components/WorkerFullMapModal', () => () => null);

jest.mock('../src/theme', () => ({
  useAppTheme: () => ({
    isDark: true,
    colors: {
      surface: '#0F172A',
      surfaceMuted: '#1E293B',
      border: '#334155',
      textDark: '#F1F5F9',
      textSub: '#CBD5E1',
      textMuted: '#94A3B8',
      primary: '#38BDF8',
      primaryLight: '#1E293B',
    },
  }),
}));

import { getNearbyWorkersApi } from '../src/services/api/workerService';
import WorkerMapSection from '../src/features/home/components/WorkerMapSection';

describe('Realtime online workers & zero-mock behavior', () => {
  beforeEach(() => {
    mockListeners.clear();
    mockGetNearbyWorkers.mockReset();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('preserves real zero metrics instead of fabricating rating or completedJobs', async () => {
    mockGetNearbyWorkers.mockResolvedValueOnce([
      { id: 'w-real', fullName: 'Nguyễn Văn Thật', currentLat: 10.8, currentLng: 106.7, ratingAvg: 0, totalReviews: 0, completedJobs: 0, distanceKm: 1.4, isOnline: true },
    ]);
    const list = await getNearbyWorkersApi(10.8, 106.7, 15);
    expect(list[0]).toMatchObject({ id: 'w-real', rating: 0, completedJobs: 0, totalReviews: 0, avatarUrl: '' });
  });

  it('updates nearby online workers immediately when workers:nearby_changed arrives', async () => {
    mockGetNearbyWorkers
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { id: 'w-rt', fullName: 'Trần Hữu Thực', currentLat: 10.8, currentLng: 106.7, rating: 4.9, totalReviews: 3, completedJobs: 3, distanceKm: 0.8, isOnline: true },
      ]);

    const { queryByText, getByText } = render(<WorkerMapSection />);
    await waitFor(() => expect(getByText('Chưa có thợ quanh đây')).toBeTruthy());

    await act(async () => {
      for (const cb of mockListeners.get('workers:nearby_changed') || []) cb({ workerId: 'w-rt', isOnline: true });
      jest.advanceTimersByTime(250);
    });

    await waitFor(() => expect(queryByText('1 thợ sẵn sàng')).toBeTruthy());
    expect(getByText('Trần Hữu Thực')).toBeTruthy();
  });
});

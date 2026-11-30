import React from 'react';
import * as ReactNative from 'react-native';
import { Appearance, Text, View } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('expo-router', () => ({
  useFocusEffect: (cb) => require('react').useEffect(cb, [cb]),
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn() }),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-system-ui', () => ({ setBackgroundColorAsync: jest.fn(async () => {}) }));
jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  hasServicesEnabledAsync: jest.fn(async () => true),
}));
jest.mock('expo-image-picker', () => ({
  getMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  let store = {};
  return {
    setItem: jest.fn(async (k, v) => { store[k] = String(v); return null; }),
    getItem: jest.fn(async (k) => store[k] || null),
    removeItem: jest.fn(async (k) => { delete store[k]; return null; }),
    multiRemove: jest.fn(async (keys) => { keys.forEach((k) => delete store[k]); return null; }),
    getAllKeys: jest.fn(async () => Object.keys(store)),
    clear: jest.fn(async () => { store = {}; return null; }),
  };
});

import { apiClient } from '../src/services/api/apiClient';
import { AuthProvider } from '../src/features/auth/context/AuthContext';
import CustomerProfileScreen from '../app/(user)/(tabs)/profile';
import { AppThemeProvider, darkColors, lightColors, resolveTheme, useAppTheme } from '../src/theme';
import {
  CUSTOMER_SETTINGS_KEY,
  DEFAULT_CUSTOMER_SETTINGS,
  useCustomerSettingsStore,
} from '../src/features/settings';

function GlobalThemeProbe() {
  const { mode, colors } = useAppTheme();
  return (
    <View testID="global-probe" style={{ backgroundColor: colors.canvas }}>
      <Text testID="global-mode">{mode}</Text>
    </View>
  );
}

describe('Customer App Global Theme Synchronization', () => {
  let mockScheme = 'light';

  beforeEach(async () => {
    jest.clearAllMocks();
    mockScheme = 'light';
    jest.spyOn(ReactNative, 'useColorScheme').mockImplementation(() => mockScheme);
    jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
    jest.spyOn(apiClient, 'get').mockResolvedValue(null);
    await AsyncStorage.clear();
    useCustomerSettingsStore.setState({
      settings: { ...DEFAULT_CUSTOMER_SETTINGS },
      loading: false,
      saving: false,
      errorMessage: '',
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('resolves light, dark, and system preferences accurately', () => {
    expect(resolveTheme('light', 'dark')).toBe('light');
    expect(resolveTheme('dark', 'light')).toBe('dark');
    expect(resolveTheme('system', 'dark')).toBe('dark');
    expect(resolveTheme('system', null)).toBe('light');
  });

  it('switches theme from Profile screen and syncs across mounted app components + storage', async () => {
    const ui = render(
      <AppThemeProvider>
        <AuthProvider>
          <GlobalThemeProbe />
          <CustomerProfileScreen />
        </AuthProvider>
      </AppThemeProvider>
    );

    expect(ui.getByTestId('global-mode').props.children).toBe('light');

    await act(async () => {
      fireEvent.press(ui.getByLabelText('Tối'));
    });

    await waitFor(() => {
      expect(ui.getByTestId('global-mode').props.children).toBe('dark');
      expect(ui.getByTestId('global-probe')).toHaveStyle({ backgroundColor: darkColors.canvas });
      expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('dark');
    });

    const persisted = JSON.parse(await AsyncStorage.getItem(CUSTOMER_SETTINGS_KEY));
    expect(persisted.theme).toBe('dark');

    await act(async () => {
      fireEvent.press(ui.getByLabelText('Sáng'));
    });

    await waitFor(() => {
      expect(ui.getByTestId('global-mode').props.children).toBe('light');
      expect(ui.getByTestId('global-probe')).toHaveStyle({ backgroundColor: lightColors.canvas });
      expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('light');
    });
  });

  it('follows OS scheme when set to system and falls back cleanly on invalid stored theme', async () => {
    await AsyncStorage.setItem(CUSTOMER_SETTINGS_KEY, JSON.stringify({ theme: 'invalid-mode' }));
    await useCustomerSettingsStore.getState().load();
    expect(useCustomerSettingsStore.getState().settings.theme).toBe('system');

    mockScheme = 'dark';
    const ui = render(
      <AppThemeProvider>
        <GlobalThemeProbe />
      </AppThemeProvider>
    );
    expect(ui.getByTestId('global-mode').props.children).toBe('dark');
  });
});

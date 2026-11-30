import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { useCustomerSettingsStore } from '../features/settings/store/customerSettingsStore';
import { darkColors, lightColors, resolveTheme } from './palettes';

const ThemeContext = createContext({
  colors: lightColors,
  mode: 'light',
  isDark: false,
  preference: 'system',
  setThemePreference: async () => {},
});

export function AppThemeProvider({ children }) {
  const preference = useCustomerSettingsStore((s) => s.settings.theme || 'system');
  const updateSetting = useCustomerSettingsStore((s) => s.updateSetting);
  const systemScheme = useColorScheme();
  const mode = resolveTheme(preference, systemScheme);
  const colors = mode === 'dark' ? darkColors : lightColors;

  useEffect(() => {
    if (useCustomerSettingsStore.getState().loading) {
      void useCustomerSettingsStore.getState().load();
    }
  }, []);

  useEffect(() => {
    Appearance.setColorScheme?.(preference === 'system' ? null : preference);
  }, [preference]);

  useEffect(() => {
    SystemUI?.setBackgroundColorAsync?.(colors.canvas)?.catch?.(() => {});
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.colorScheme = mode;
    }
  }, [colors.canvas, mode]);

  const setThemePreference = useCallback(
    (nextPref) => updateSetting('theme', nextPref),
    [updateSetting]
  );

  const value = useMemo(
    () => ({ colors, mode, isDark: mode === 'dark', preference, setThemePreference }),
    [colors, mode, preference, setThemePreference]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}

export { ThemeModeSelector } from './ThemeModeSelector';
export { lightColors, darkColors, THEME_PREFERENCES, resolveTheme } from './palettes';

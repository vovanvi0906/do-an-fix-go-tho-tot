import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { Appearance, useColorScheme, Platform } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { useSettingsStore } from '../features/settings/settingsStore';
import { darkColors, lightColors, resolveTheme } from './palettes';

const ThemeContext = createContext({ colors: lightColors, mode: 'light', isDark: false, preference: 'system' });
export function AppThemeProvider({ children }) {
  const preference = useSettingsStore(state => state.settings.theme || 'system');
  const systemScheme = useColorScheme();
  const mode = resolveTheme(preference, systemScheme);
  const colors = mode === 'dark' ? darkColors : lightColors;
  useEffect(() => {
    if (useSettingsStore.getState().loading) void useSettingsStore.getState().load();
  }, []);
  useEffect(() => {
    // Also themes native alerts and pickers. null restores following the OS.
    Appearance.setColorScheme?.(preference === 'system' ? null : preference);
  }, [preference]);
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.colorScheme = mode;
    }
  }, [colors, mode]);
  const value = useMemo(() => ({ colors, mode, isDark: mode === 'dark', preference }), [colors, mode, preference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useAppTheme() { return useContext(ThemeContext); }

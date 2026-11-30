import React, { useState } from 'react';
import * as ReactNative from 'react-native';
import { Text, Pressable, Appearance } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppThemeProvider, useAppTheme } from './index';
import { darkColors, lightColors, resolveTheme } from './palettes';
import { DEFAULT_SETTINGS, SETTINGS_KEY, useSettingsStore } from '../features/settings/settingsStore';
import { Page, Card, Heading, useWorkerUI } from '../features/workbench/WorkerUI';

jest.mock('expo-system-ui', () => ({ setBackgroundColorAsync: jest.fn(async () => {}) }));
let mockScheme;
function Probe() {
  const { mode } = useAppTheme();
  const { C, u } = useWorkerUI();
  const [count, setCount] = useState(0);
  return <Page nativeID="theme-page"><Heading title="Kiểm tra giao diện" /><Card nativeID="theme-card">
    <Text testID="theme-mode" style={u.body}>{mode}</Text>
    <Text testID="theme-text" style={{ color: C.ink }}>{count}</Text>
    <Pressable accessibilityLabel="Giữ trạng thái" onPress={() => setCount(count + 1)}><Text>Tăng</Text></Pressable>
  </Card></Page>;
}
beforeEach(() => {
  jest.clearAllMocks();
  mockScheme = 'light';
  jest.spyOn(ReactNative, 'useColorScheme').mockImplementation(() => mockScheme);
  jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
  useSettingsStore.setState({ settings: { ...DEFAULT_SETTINGS }, loading: false, saving: false, error: '' });
});
afterEach(() => jest.restoreAllMocks());
test('resolves all preferences, including an unknown OS scheme', () => {
  expect(resolveTheme('light', 'dark')).toBe('light');
  expect(resolveTheme('dark', 'light')).toBe('dark');
  expect(resolveTheme('system', 'dark')).toBe('dark');
  expect(resolveTheme('system', null)).toBe('light');
});
test('changes mounted screens immediately and retains their state', async () => {
  const ui = render(<AppThemeProvider><Probe /></AppThemeProvider>);
  fireEvent.press(ui.getByLabelText('Giữ trạng thái'));
  await act(async () => { await useSettingsStore.getState().update('theme', 'dark'); });
  expect(ui.getByTestId('theme-mode').props.children).toBe('dark');
  expect(ui.getByTestId('theme-text').props.children).toBe(1);
  expect(ui.getByTestId('theme-text')).toHaveStyle({ color: darkColors.ink });
  expect(ui.UNSAFE_getAllByProps({ nativeID: 'theme-card' }).find(node => node.props.style)).toHaveStyle({ backgroundColor: darkColors.paper });
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('dark');
  const persisted = JSON.parse(await AsyncStorage.getItem(SETTINGS_KEY));
  expect(persisted).toEqual({ ...DEFAULT_SETTINGS, theme: 'dark' });
});
test('system follows OS changes while explicit selection remains fixed', async () => {
  const ui = render(<AppThemeProvider><Probe /></AppThemeProvider>);
  mockScheme = 'dark';
  ui.rerender(<AppThemeProvider><Probe /></AppThemeProvider>);
  expect(ui.getByTestId('theme-mode').props.children).toBe('dark');
  expect(Appearance.setColorScheme).toHaveBeenCalledWith(null);
  await act(async () => { await useSettingsStore.getState().update('theme', 'light'); });
  expect(ui.getByTestId('theme-mode').props.children).toBe('light');
  expect(ui.getByTestId('theme-text')).toHaveStyle({ color: lightColors.ink });
});
test('restores saved theme, validates unknown values, preserves other preferences', async () => {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...DEFAULT_SETTINGS, theme: 'dark', notificationSound: false }));
  await useSettingsStore.getState().load();
  expect(useSettingsStore.getState().settings).toEqual({ ...DEFAULT_SETTINGS, theme: 'dark', notificationSound: false });
  await useSettingsStore.getState().update('theme', 'invalid');
  expect(useSettingsStore.getState().settings.theme).toBe('dark');
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: 'invalid' }));
  await useSettingsStore.getState().load();
  expect(useSettingsStore.getState().settings.theme).toBe('system');
});
test('failed persistence restores previous visual theme and exposes retry error', async () => {
  const ui = render(<AppThemeProvider><Probe /></AppThemeProvider>);
  jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
  await act(async () => { await useSettingsStore.getState().update('theme', 'dark'); });
  expect(ui.getByTestId('theme-mode').props.children).toBe('light');
  expect(useSettingsStore.getState().settings.theme).toBe('system');
  expect(useSettingsStore.getState().error).toContain('hoàn tác');
});

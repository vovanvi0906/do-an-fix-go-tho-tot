import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { THEME_PREFERENCES } from '../../theme/palettes';

// Device preferences only. Account notification preferences require a server API.
export const SETTINGS_KEY = 'fixgo_worker_device_settings_v1';
export const DEFAULT_SETTINGS = { notificationSound: true, newOrderVibration: true, theme: 'system' };
let loadingPromise;
let writing = false;
export const useSettingsStore = create((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loading: true,
  saving: false,
  error: '',
  async load() {
    if (loadingPromise) return loadingPromise;
    set({ loading: true, error: '' });
    loadingPromise = (async () => {
      try {
        const raw = await AsyncStorage.getItem(SETTINGS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        const settings = { ...DEFAULT_SETTINGS };
        Object.keys(settings).forEach(key => {
          if (key === 'theme' ? THEME_PREFERENCES.includes(parsed?.[key]) : typeof parsed?.[key] === 'boolean') settings[key] = parsed[key];
        });
        set({ settings, loading: false });
      } catch {
        set({ loading: false, error: 'Không thể đọc cài đặt. Vui lòng thử lại.' });
      } finally { loadingPromise = undefined; }
    })();
    return loadingPromise;
  },
  async update(key, value) {
    if (writing || get().loading || get().error || !Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, key) || (key === 'theme' ? !THEME_PREFERENCES.includes(value) : typeof value !== 'boolean')) return;
    writing = true;
    const previous = get().settings;
    const settings = { ...previous, [key]: value };
    set({ settings, saving: true, error: '' });
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      set({ settings: previous, error: 'Không thể lưu cài đặt. Thay đổi đã được hoàn tác; hãy thử lại.' });
    } finally { writing = false; set({ saving: false }); }
  },
}));

import { create } from 'zustand';
import { THEME_PREFERENCES } from '../../../theme/palettes';
import {
  DEFAULT_CUSTOMER_SETTINGS,
  loadCustomerSettings,
  saveCustomerSettings,
} from '../services/customerSettingsStorage';

let loadPromise = null;

function isValidValue(key, value) {
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_CUSTOMER_SETTINGS, key)) return false;
  return key === 'theme' ? THEME_PREFERENCES.includes(value) : typeof value === 'boolean';
}

export const useCustomerSettingsStore = create((set, get) => ({
  settings: { ...DEFAULT_CUSTOMER_SETTINGS },
  loading: true,
  saving: false,
  errorMessage: '',

  async load() {
    if (loadPromise) return loadPromise;
    set({ loading: true, errorMessage: '' });
    loadPromise = (async () => {
      try {
        const loaded = await loadCustomerSettings();
        set({ settings: loaded, loading: false });
      } catch {
        set({ loading: false, errorMessage: 'Không thể đọc cài đặt. Vui lòng thử lại.' });
      } finally {
        loadPromise = null;
      }
    })();
    return loadPromise;
  },

  async updateSetting(key, value) {
    if (!isValidValue(key, value)) return;
    const prev = get().settings;
    const next = { ...prev, [key]: value };
    set({ settings: next, saving: true, errorMessage: '' });
    try {
      await saveCustomerSettings(next);
    } catch {
      set({ settings: prev, errorMessage: 'Không thể lưu thay đổi. Thay đổi đã được hoàn tác.' });
    } finally {
      set({ saving: false });
    }
  },
}));

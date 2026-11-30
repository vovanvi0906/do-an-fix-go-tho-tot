import AsyncStorage from '@react-native-async-storage/async-storage';
import { orderStorage } from '../../../services/storage/orderStorage';
import { THEME_PREFERENCES } from '../../../theme/palettes';

export const CUSTOMER_SETTINGS_KEY = 'fixgo_customer_settings_v1';

export const DEFAULT_CUSTOMER_SETTINGS = {
  orderUpdates: true,
  promotions: true,
  soundEnabled: true,
  autoLocate: true,
  theme: 'system',
};

export function sanitizeCustomerSettings(parsed) {
  const merged = { ...DEFAULT_CUSTOMER_SETTINGS };
  Object.keys(DEFAULT_CUSTOMER_SETTINGS).forEach((key) => {
    if (key === 'theme') {
      if (THEME_PREFERENCES.includes(parsed?.theme)) merged.theme = parsed.theme;
    } else if (typeof parsed?.[key] === 'boolean') {
      merged[key] = parsed[key];
    }
  });
  return merged;
}

export async function loadCustomerSettings() {
  try {
    const raw = await AsyncStorage.getItem(CUSTOMER_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_CUSTOMER_SETTINGS };
    return sanitizeCustomerSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CUSTOMER_SETTINGS };
  }
}

export async function saveCustomerSettings(nextSettings) {
  await AsyncStorage.setItem(CUSTOMER_SETTINGS_KEY, JSON.stringify(nextSettings));
  return nextSettings;
}

export async function clearCustomerLocalCache() {
  await orderStorage.clearAllLocalOrders();
}

import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Only non-sensitive device info. Never tokens, location, logs or face data.
export function collectTechnicalContext(screen) {
  return {
    appVersion: Constants.expoConfig?.version || 'unknown',
    buildNumber: String(
      Constants.expoConfig?.android?.versionCode || Constants.expoConfig?.ios?.buildNumber || 'unknown',
    ),
    platform: Platform.OS,
    osVersion: String(Platform.Version ?? 'unknown'),
    screen: screen || 'help-center',
    occurredAt: new Date().toISOString(),
  };
}

export const TECHNICAL_FIELDS_LABEL =
  'Phiên bản ứng dụng, số bản dựng, nền tảng, phiên bản hệ điều hành, màn hình liên quan và thời điểm gửi.';

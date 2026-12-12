import { LogBox, Platform } from 'react-native';

// Load before app modules so startup, API and socket debug logs stay silent.
// Warnings and errors remain available for diagnostics.
console.log = () => {};

// Keep development diagnostics out of the phone UI, including API error banners.
if (__DEV__ && Platform.OS !== 'web') {
  LogBox.ignoreAllLogs(true);
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import { clearCustomerLocalCache } from '../services/customerSettingsStorage';
import { useCustomerSettingsStore } from '../store/customerSettingsStore';
import {
  formatPermissionStatus,
  readCustomerPermissions,
  requestOrOpenPermission,
} from '../services/customerPermissions';

export function useCustomerSettings() {
  const settings = useCustomerSettingsStore((s) => s.settings);
  const loading = useCustomerSettingsStore((s) => s.loading);
  const saving = useCustomerSettingsStore((s) => s.saving);
  const storeError = useCustomerSettingsStore((s) => s.errorMessage);
  const updateSetting = useCustomerSettingsStore((s) => s.updateSetting);
  const loadStore = useCustomerSettingsStore((s) => s.load);

  const [permissions, setPermissions] = useState({});
  const [permissionBusy, setPermissionBusy] = useState(false);
  const [permissionError, setPermissionError] = useState('');
  const mountedRef = useRef(true);

  const refreshPermissions = useCallback(async () => {
    const next = await readCustomerPermissions();
    if (mountedRef.current) setPermissions(next);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (useCustomerSettingsStore.getState().loading) void loadStore();
    void refreshPermissions();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshPermissions();
    });
    return () => { mountedRef.current = false; sub.remove(); };
  }, [loadStore, refreshPermissions]);

  const handlePermissionPress = useCallback(async (type) => {
    setPermissionBusy(true);
    setPermissionError('');
    try {
      await requestOrOpenPermission(type);
      await refreshPermissions();
    } catch (err) {
      if (mountedRef.current) setPermissionError(err?.message || 'Không thể mở cài đặt thiết bị.');
    } finally {
      if (mountedRef.current) setPermissionBusy(false);
    }
  }, [refreshPermissions]);

  const confirmClearCache = useCallback(() => {
    Alert.alert(
      'Xóa bộ nhớ đệm tạm',
      'Thao tác này làm mới danh sách đơn hàng lưu tạm trên thiết bị và không đăng xuất tài khoản của bạn.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa ngay',
          style: 'destructive',
          onPress: async () => {
            await clearCustomerLocalCache();
            Alert.alert('Hoàn tất', 'Đã dọn dẹp bộ nhớ đệm tạm thành công.');
          },
        },
      ]
    );
  }, []);

  return {
    settings,
    loading,
    saving,
    permissionBusy,
    errorMessage: permissionError || storeError,
    locationMeta: formatPermissionStatus(permissions.location),
    mediaMeta: formatPermissionStatus(permissions.media),
    gpsEnabled: permissions.gpsEnabled,
    toggleSetting: updateSetting,
    handlePermissionPress,
    confirmClearCache,
  };
}

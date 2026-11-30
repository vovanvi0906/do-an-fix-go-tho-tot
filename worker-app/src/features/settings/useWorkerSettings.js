import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSettingsStore } from './settingsStore';
import { managePermission, permissionLabel, readPermissions } from './permissionService';

export function useWorkerSettings() {
  const store = useSettingsStore();
  const [permissions, setPermissions] = useState({});
  const [permissionError, setPermissionError] = useState('');
  const [permissionBusy, setPermissionBusy] = useState(false);
  const alive = useRef(false);
  const sequence = useRef(0);
  const busy = useRef(false);
  const checkPermissions = useCallback(async () => {
    const request = ++sequence.current;
    const result = await readPermissions();
    if (alive.current && request === sequence.current) setPermissions(result);
  }, []);
  useEffect(() => {
    alive.current = true;
    if (useSettingsStore.getState().loading) void store.load();
    void checkPermissions();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void checkPermissions();
    });
    return () => { alive.current = false; sequence.current++; sub.remove(); };
  }, [checkPermissions, store.load]);
  const handlePermissionPress = useCallback(async type => {
    if (busy.current) return;
    busy.current = true;
    setPermissionBusy(true);
    setPermissionError('');
    try { await managePermission(type); await checkPermissions(); }
    catch (error) { if (alive.current) setPermissionError(error.message || 'Không thể mở cài đặt thiết bị.'); }
    finally { busy.current = false; if (alive.current) setPermissionBusy(false); }
  }, [checkPermissions]);
  return {
    ...store, permissions, permissionError, permissionBusy,
    locationStatus: `${permissionLabel(permissions.location)}${permissions.gps === false ? ' · GPS đang tắt' : permissions.gps == null ? ' · Chưa xác định GPS' : ''}`,
    cameraStatus: permissionLabel(permissions.camera),
    notificationStatus: permissionLabel(permissions.notification),
    updateSetting: store.update, handlePermissionPress,
  };
}

import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../auth';
import { useAppTheme } from '../../../theme';
import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import AvatarSourceSheet from './AvatarSourceSheet';

export default function WorkerAvatarEditor({ initialUrl, disabled = false, onBusyChange }) {
  const { user, uploadAvatar } = useAuth();
  const { colors: C } = useAppTheme();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState(null), [error, setError] = useState('');
  const lock = useRef(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const avatar = uploadedUrl || user?.avatarUrl || user?.workerProfile?.avatarUrl || initialUrl;
  const choose = async (source) => {
    if (lock.current || disabled) return;
    lock.current = true; setOpen(false); setBusy(true); setError(''); onBusyChange?.(true);
    try {
      const camera = source === 'camera';
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!alive.current) return;
      if (!permission.granted) {
        setError(camera ? 'Vui lòng cho phép truy cập máy ảnh trong cài đặt điện thoại.' : 'Vui lòng cho phép truy cập thư viện ảnh trong cài đặt điện thoại.');
        return;
      }
      const options = { allowsEditing: true, aspect: [1, 1], quality: 0.8, mediaTypes: ['images'] };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!alive.current || result.canceled) return;
      const uri = result.assets?.[0]?.uri;
      if (!uri) throw new Error('Chưa đọc được ảnh đã chọn. Vui lòng thử lại.');
      const response = await uploadAvatar(uri);
      if (!alive.current) return;
      const data = response?.data || response;
      if (!data?.avatarUrl) throw new Error('Máy chủ chưa xác nhận ảnh đại diện mới. Vui lòng thử lại.');
      setUploadedUrl(data.avatarUrl);
    } catch (failure) {
      if (alive.current) setError(failure.message || 'Chưa cập nhật được ảnh đại diện. Vui lòng thử lại.');
    } finally {
      lock.current = false;
      if (alive.current) { setBusy(false); onBusyChange?.(false); }
    }
  };
  return (
    <View style={s.wrap}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đổi ảnh đại diện thợ" accessibilityState={{ disabled: busy || disabled, busy }} disabled={busy || disabled} onPress={() => setOpen(true)} style={s.control}>
        <View style={[s.avatar, { backgroundColor: C.brandTint, borderColor: C.border }]}>
          {avatar ? <Image accessibilityLabel="Ảnh đại diện thợ" source={{ uri: avatar }} style={s.image} /> : <Ionicons name="person-outline" size={44} color={C.brand} />}
        </View>
        <View style={[s.badge, { backgroundColor: C.brand, borderColor: C.surface }]}><Ionicons name="camera" size={18} color={C.onBrand} /></View>
      </Pressable>
      <Pressable accessibilityRole="button" disabled={busy || disabled} onPress={() => setOpen(true)} style={s.button}>
        <Text style={[s.label, { color: C.brand }]}>{busy ? 'Đang cập nhật ảnh…' : 'Đổi ảnh đại diện'}</Text>
      </Pressable>
      {!!uploadedUrl && !error && <Text accessibilityLiveRegion="polite" style={{ color: C.success }}>Đã cập nhật ảnh đại diện</Text>}
      {!!error && <Text accessibilityRole="alert" style={[s.error, { color: C.danger }]}>{error}</Text>}
      <AvatarSourceSheet visible={open} onClose={() => setOpen(false)} onCamera={() => void choose('camera')} onLibrary={() => void choose('library')} />
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  control: { position: 'relative' },
  avatar: { width: 104, height: 104, borderRadius: radius.pill, borderWidth: 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  badge: { position: 'absolute', bottom: 0, right: 0, width: 34, height: 34, borderRadius: radius.pill, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: componentSize.touch, justifyContent: 'center', paddingHorizontal: spacing.lg },
  label: { ...typography.label }, error: { ...typography.caption, textAlign: 'center' },
});

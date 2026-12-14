import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { spacing, typography } from '../../../theme/tokens';
import BookingLocationPicker from '../../booking/components/BookingLocationPicker';
import { addressText, customerAddressService } from '../services/customerAddressService';

export default function DefaultAddressField({ userId }) {
  const { colors: C } = useAppTheme();
  const [address, setAddress] = useState(null), [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(true), [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const active = useRef(false), lock = useRef(false);
  useEffect(() => {
    active.current = true;
    setBusy(true); setError(''); setAddress(null);
    if (!userId) { setBusy(false); return () => { active.current = false; }; }
    let current = true;
    customerAddressService.getDefault().then((saved) => {
      if (current) setAddress(saved);
    }).catch((failure) => { if (current) setError(failure.message); })
      .finally(() => { if (current) setBusy(false); });
    return () => { current = false; active.current = false; };
  }, [userId, revision]);
  const save = async (point) => {
    if (lock.current) return;
    lock.current = true; setOpen(false); setBusy(true); setError('');
    try {
      const saved = await customerAddressService.saveDefault(address, point);
      if (active.current) setAddress(saved);
    } catch (failure) { if (active.current) setError(failure.message); }
    finally { lock.current = false; if (active.current) setBusy(false); }
  };
  return (
    <View style={s.wrap}>
      <Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa địa chỉ mặc định" disabled={busy || !userId || !!error} onPress={() => setOpen(true)} style={s.row}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={[s.label, { color: C.textSecondary }]}>Địa chỉ mặc định</Text>
          <Text style={[s.value, { color: address ? C.text : C.textMuted }]}>{busy ? 'Đang cập nhật địa chỉ…' : addressText(address) || 'Thêm địa chỉ nhà của bạn'}</Text>
          <Text style={[s.caption, { color: C.textMuted }]}>Dùng khi đặt dịch vụ. Bạn có thể đổi điểm nhận thợ cho từng đơn.</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={C.textMuted} />
      </Pressable>
      {!!error && <><Text accessibilityRole="alert" style={{ color: C.danger }}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setRevision((value) => value + 1)} style={s.retry}><Text style={{ color: C.brand }}>Tải lại địa chỉ</Text></Pressable></>}
      {open && <BookingLocationPicker visible title="Địa chỉ mặc định" confirmLabel="Lưu địa chỉ mặc định" initial={address ? { lat: address.latitude, lng: address.longitude } : null} address={addressText(address)} onClose={() => setOpen(false)} onConfirm={save} />}
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { paddingVertical: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { ...typography.caption }, value: { ...typography.body, fontWeight: '600' }, caption: { ...typography.caption },
  retry: { paddingVertical: spacing.md },
});

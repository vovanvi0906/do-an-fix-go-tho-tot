import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { radius, spacing, typography } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme';
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { apiClient } from '../../../services/api/apiClient';
import { catalogService } from '../../../services/api/catalogService';
import { ServiceSelector, useCatalogRealtime } from '../../my-services';

export function WorkerApprovalForm({ profile, onSaved }) {
  const { colors: C } = useAppTheme();
  const [name, setName] = useState(profile.fullName || '');
  const [idCard, setIdCard] = useState(profile.idCardNumber || '');
  const [services, setServices] = useState(null);
  const [selected, setSelected] = useState(() => (profile.workerServices || []).map(item => item.serviceId));
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  const [retry, setRetry] = useState(0);
  useCatalogRealtime(() => setRetry(value => value + 1));
  useEffect(() => {
    let current = true;
    catalogService.getServices().then(items => {
      if (current) { setServices(items.filter(item => item.isActive)); setError(''); }
    }).catch(err => { if (current) setError(err.message); });
    return () => { current = false; };
  }, [retry]);
  const submit = async () => {
    if (lock.current) return;
    if (!name.trim() || !/^\d{12}$/.test(idCard.trim()) || !selected.length) {
      setError('Cần họ tên, CCCD 12 chữ số và ít nhất một dịch vụ.'); return;
    }
    lock.current = true; setPending(true); setError('');
    try {
      await apiClient.patch('/workers/me', { fullName: name.trim(), idCardNumber: idCard.trim() });
      await apiClient.put('/workers/me/services', { serviceIds: selected });
      await apiClient.post('/workers/me/submit-approval');
      await onSaved();
    } catch (err) { setError(err.message); }
    finally { lock.current = false; setPending(false); }
  };
  return <View nativeID="worker-approval-form" style={{ padding: spacing.lg, gap: spacing.md, backgroundColor: C.paper, borderRadius: radius.control }}>
    <Text nativeID="worker-approval-title" style={{ color: C.ink }}>Hoàn thiện hồ sơ và nộp duyệt</Text>
    <Input style={{ color: C.ink, backgroundColor: C.input, padding: spacing.md, borderRadius: radius.compact }} placeholderTextColor={C.muted} nativeID="worker-approval-name" accessibilityLabel="Họ tên thợ" value={name} onChangeText={setName} label="Họ và tên" placeholder="Nhập họ và tên" editable={!pending} />
    <Input style={{ color: C.ink, backgroundColor: C.input, padding: spacing.md, borderRadius: radius.compact }} placeholderTextColor={C.muted} nativeID="worker-approval-id-card" accessibilityLabel="Số CCCD" value={idCard} onChangeText={setIdCard} label="Số CCCD" placeholder="CCCD 12 chữ số" keyboardType="number-pad" maxLength={12} editable={!pending} />
    <Text style={{ color: C.ink }}>Kỹ năng tự khai không thay thế dịch vụ đăng ký. Chọn dịch vụ bạn có thể thực hiện:</Text>
    {services === null && !error ? <ActivityIndicator /> : null}
    {services?.length === 0 ? <Text style={{ color: C.ink }}>Chưa có dịch vụ khả dụng. Vui lòng liên hệ hỗ trợ.</Text> : null}
    {/* Shared selector (Danh mục → Đối tượng → Dịch vụ); submit behaviour below is unchanged. */}
    {services?.length ? <ServiceSelector services={services} selected={selected} disabled={pending} idPrefix="worker-approval-service"
      onToggle={id => setSelected(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id])} /> : null}
    {error ? <Text accessibilityRole="alert" style={{ ...typography.body, color: C.danger }}>{error}</Text> : null}
    {services === null && error ? <TouchableOpacity nativeID="worker-approval-retry" onPress={() => setRetry(value => value + 1)}><Text style={{ color: C.ink }}>Tải lại dịch vụ</Text></TouchableOpacity> : null}
    <Text style={{ color: C.ink }}>Hồ sơ cần quản trị viên phê duyệt. Chưa có chức năng gửi ảnh giấy tờ hoặc đăng ký ảnh khuôn mặt trong contract hiện tại; liên hệ hỗ trợ nếu cần bổ sung.</Text>
    <Button nativeID="worker-approval-submit" disabled={pending || !services?.length} onPress={submit} loading={pending}>{pending ? 'Đang nộp hồ sơ…' : 'Lưu và nộp duyệt'}</Button>
  </View>;
}

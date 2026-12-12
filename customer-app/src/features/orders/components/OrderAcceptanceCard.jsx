import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme';
import React, { useRef, useState } from 'react';
import { View, Text, Image, TouchableOpacity, TextInput, Modal, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { orderService } from '../../../services/api/orderService';

export function OrderAcceptanceCard({ order, disabled, onUpdated }) {
  const { colors: C } = useAppTheme();
  const s = React.useMemo(() => createStyles(C), [C]);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');
  const lock = useRef(false);
  const available = ['AWAITING_ACCEPTANCE', 'AWAITING_CONFIRMATION'].includes(order.status);
  if (!available) return null;
  const submit = async dispute => {
    if (lock.current || disabled) return;
    if (dispute && !reason.trim()) { setError('Vui lòng nhập vấn đề cần thợ kiểm tra lại.'); return; }
    lock.current = true; setPending(true); setError('');
    try {
      const result = dispute ? await orderService.disputeOrder(order.id, { reason: reason.trim() }) : await orderService.acceptCompletion(order.id);
      const expected = dispute ? 'DISPUTED' : 'COMPLETED';
      if (result?.success !== true || result?.order?.id !== order.id || result.order.status !== expected)
        throw new Error('Chưa xác nhận được kết quả. Vui lòng tải lại đơn hàng.');
      setConfirming(false);
      await onUpdated();
    } catch (err) {
      setError(err.message || 'Chưa gửi được yêu cầu. Vui lòng thử lại.');
      await onUpdated();
    } finally { lock.current = false; setPending(false); }
  };
  const confirm = () => { setError(''); setConfirming(true); };
  const closeConfirm = () => { if (!lock.current) setConfirming(false); };
  return <View nativeID="order-acceptance-card" style={s.card}>
    <View style={s.heading}><Ionicons name="checkmark-done-circle-outline" size={26} color={C.primary} /><Text style={s.title}>Kiểm tra & nghiệm thu</Text></View>
    <Text style={s.description}>Thợ đã hoàn thành. Hãy kiểm tra thực tế và đối chiếu ảnh trước khi xác nhận.</Text>
    <View style={s.photos}>{['BEFORE', 'AFTER'].map(type => {
      const photo = [...(order.images || [])].reverse().find(item => item.type === type);
      return <View key={type} style={s.photoItem}>
        {photo?.url ? <Image source={{ uri: photo.url }} style={s.photo} /> : <View style={[s.photo, s.emptyPhoto]}><Text style={s.description}>Chưa có ảnh</Text></View>}
        <Text style={s.caption}>{type === 'BEFORE' ? 'Trước khi làm' : 'Sau khi làm'}</Text>
      </View>;
    })}</View>
    {error && !confirming ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
    {disabled ? <Text style={s.error}>Kết nối lại để gửi xác nhận nghiệm thu.</Text> : null}
    {reporting ? <>
      <View style={s.reportNotice}><Text style={s.reportTitle}>Kết quả chưa đạt yêu cầu</Text><Text style={s.reportDescription}>Mô tả phần chưa đạt. Khi gửi, đơn chuyển sang xử lý khiếu nại và chưa hoàn tất đơn. Thao tác này chưa tạo lịch thợ quay lại.</Text></View>
      <TextInput placeholderTextColor={C.textMuted} accessibilityLabel="Nội dung cần kiểm tra lại" value={reason} onChangeText={setReason} editable={!pending} multiline placeholder="Mô tả vấn đề bạn chưa hài lòng…" style={s.input} />
      <TouchableOpacity accessibilityRole="button" disabled={pending || disabled} onPress={() => submit(true)} style={[s.primary, (pending || disabled) && s.disabled]}><Text style={s.primaryText}>{pending ? 'Đang gửi…' : 'Gửi yêu cầu kiểm tra lại'}</Text></TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" disabled={pending} onPress={() => setReporting(false)} style={s.secondary}><Text style={s.secondaryText}>Quay lại nghiệm thu</Text></TouchableOpacity>
    </> : <>
      <TouchableOpacity nativeID="order-accept-button" accessibilityRole="button" disabled={pending || disabled} onPress={confirm} style={[s.primary, (pending || disabled) && s.disabled]}><Text style={s.primaryText}>{pending ? 'Đang xác nhận…' : 'Xác nhận nghiệm thu'}</Text></TouchableOpacity>
      <TouchableOpacity nativeID="order-request-recheck-button" accessibilityRole="button"
        accessibilityHint="Mở phần mô tả kết quả chưa đạt trước khi gửi yêu cầu xử lý khiếu nại"
        disabled={pending || disabled} onPress={() => setReporting(true)} style={[s.recheckButton, (pending || disabled) && s.disabled]}>
        <Ionicons name="alert-circle-outline" size={25} color={C.amber} />
        <View style={s.recheckCopy}><Text style={s.recheckTitle}>Chưa đạt — yêu cầu kiểm tra lại</Text><Text style={s.recheckDescription}>Báo phần chưa đạt trước khi nghiệm thu</Text></View>
        <Ionicons name="chevron-forward" size={18} color={C.amber} />
      </TouchableOpacity>
    </>}
    <Modal visible={confirming} transparent animationType="fade" onRequestClose={closeConfirm}>
      <View style={s.modalOverlay}>
        <ScrollView contentContainerStyle={s.modalContainer} bounces={false}>
          <View accessibilityViewIsModal nativeID="order-accept-confirm-dialog" style={s.modalCard}>
            <View style={s.modalIcon}><Ionicons name="checkmark-done-outline" size={30} color={C.primary} /></View>
            <Text accessibilityRole="header" style={s.modalTitle}>Xác nhận kết quả sửa chữa</Text>
            <Text style={s.modalDescription}>Bạn đã kiểm tra và hài lòng với kết quả công việc?</Text>
            <View style={s.modalNotice}>
              <Ionicons name="information-circle-outline" size={21} color={C.primary} />
              <Text style={s.modalNoticeText}>Sau khi đồng ý nghiệm thu, đơn hàng sẽ hoàn tất ngay. Bạn thanh toán trực tiếp cho thợ bằng tiền mặt hoặc chuyển khoản.</Text>
            </View>
            {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
            {disabled ? <Text style={s.error}>Kết nối lại để xác nhận nghiệm thu.</Text> : null}
            <TouchableOpacity nativeID="order-accept-confirm-button" accessibilityRole="button" disabled={pending || disabled}
              onPress={() => submit(false)} style={[s.primary, (pending || disabled) && s.disabled]}>
              <Text style={s.primaryText}>{pending ? 'Đang xác nhận…' : 'Đồng ý nghiệm thu'}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" disabled={pending} onPress={closeConfirm} style={[s.modalCancel, pending && s.disabled]}>
              <Text style={s.secondaryText}>Quay lại kiểm tra</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  </View>;
}
const createStyles = C => StyleSheet.create({
  modalOverlay: { flex: 1, backgroundColor: C.overlay },
  modalContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.section, paddingVertical: spacing.touch },
  modalCard: { width: '100%', maxWidth: 420, backgroundColor: C.surface, borderRadius: radius.card, padding: spacing.section, borderWidth: 1, borderColor: C.border, gap: spacing.lg },
  modalIcon: { width: 60, height: 60, borderRadius: radius.card, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  modalTitle: { color: C.textDark, fontSize: typography.section.fontSize, fontWeight: '700', textAlign: 'center', lineHeight: typography.section.lineHeight },
  modalDescription: { color: C.textSub, fontSize: typography.caption.fontSize, lineHeight: typography.body.lineHeight, textAlign: 'center' },
  modalNotice: { backgroundColor: C.primaryLight, padding: spacing.md, borderRadius: radius.control, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  modalNoticeText: { flex: 1, color: C.textBody, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  modalCancel: { minHeight: componentSize.touch, padding: spacing.md, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border, borderRadius: radius.control },
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.primary, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, title: { flex: 1, fontSize: typography.section.fontSize, fontWeight: '700', color: C.textDark },
  description: { color: C.textSub, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  photos: { flexDirection: 'row', gap: spacing.md }, photoItem: { flex: 1, gap: spacing.sm }, photo: { width: '100%', aspectRatio: 1, borderRadius: radius.control, backgroundColor: C.surfaceMuted },
  emptyPhoto: { alignItems: 'center', justifyContent: 'center' }, caption: { color: C.textBody, fontSize: typography.caption.fontSize, textAlign: 'center', fontWeight: '600' },
  primary: { minHeight: componentSize.input, borderRadius: radius.control, backgroundColor: C.primary, padding: spacing.md, alignItems: 'center', justifyContent: 'center' }, primaryText: { color: C.onPrimary, fontSize: typography.body.fontSize, fontWeight: '700' },
  recheckButton: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.control, borderWidth: 1.5, borderColor: C.amber, backgroundColor: C.amberLight },
  recheckCopy: { flex: 1, gap: spacing.xs }, recheckTitle: { color: C.amber, fontSize: typography.caption.fontSize, fontWeight: '700', lineHeight: typography.caption.lineHeight },
  recheckDescription: { color: C.textBody, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  reportNotice: { backgroundColor: C.amberLight, padding: spacing.md, borderRadius: radius.control, gap: spacing.xs }, reportTitle: { color: C.amber, fontSize: typography.caption.fontSize, fontWeight: '700' },
  reportDescription: { color: C.textBody, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  secondary: { minHeight: componentSize.touch, alignItems: 'center', justifyContent: 'center' }, secondaryText: { color: C.textBody, fontSize: typography.caption.fontSize, fontWeight: '600' },
  error: { color: C.amber, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight }, disabled: { opacity: 0.5 }, input: { minHeight: 90, padding: spacing.md, borderWidth: 1, borderColor: C.border, borderRadius: radius.control, textAlignVertical: 'top', backgroundColor: C.inputBg, color: C.textDark },
});

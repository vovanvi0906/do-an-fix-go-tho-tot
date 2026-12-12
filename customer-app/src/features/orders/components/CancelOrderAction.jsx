import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { useAppTheme } from '../../../theme';
import { radius, spacing, typography, componentSize } from '../../../theme/tokens';

export function CancelOrderAction({ order, disabled = false, onCancel, onRefresh, onCancelled, onError, draft }) {
  const { colors: C } = useAppTheme();
  const s = styles(C);
  const [open, setOpen] = useState(draft?.open || false);
  const [reason, setReason] = useState(draft?.reason || '');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(draft?.error || '');
  const lock = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const policy = order.cancellation;
  // The server supplies eligibility and the fee after checking order access.
  if (!policy?.allowed || !Number.isSafeInteger(policy.fee) || policy.fee < 0) return null;
  const close = () => { if (!lock.current) { setOpen(false); if (draft) draft.open = false; } };
  const changeReason = value => { setReason(value); if (draft) draft.reason = value; };
  const submit = async () => {
    if (lock.current || disabled || !reason.trim()) return;
    lock.current = true; setPending(true); setError('');
    try {
      const response = await onCancel(reason.trim(), policy.fee);
      const result = response?.data || response;
      if (result?.success !== true || result.order?.id !== order.id || result.order?.status !== 'CANCELLED')
        throw new Error('Máy chủ chưa xác nhận hủy đơn. Hãy tải lại trạng thái trước khi thử lại.');
      if (!alive.current) return;
      setOpen(false);
      if (draft) { draft.open = false; draft.reason = ''; draft.error = ''; }
      onCancelled?.();
    } catch (err) {
      if (!alive.current) return;
      const message = err.response?.data?.message || err.message || 'Chưa hủy được đơn. Vui lòng thử lại.';
      const text = Array.isArray(message) ? message.join('\n') : message;
      setError(text);
      if (draft) draft.error = text;
      onError?.(message);
    } finally {
      // Refetch even after a timeout/conflict: never assume that cancellation failed.
      try {
        if (alive.current) await onRefresh?.();
      } catch (_) {
        if (alive.current) setError('Chưa tải lại được trạng thái đơn. Kiểm tra kết nối trước khi thử lại.');
      } finally {
        lock.current = false;
        if (alive.current) setPending(false);
      }
    }
  };
  return <>
    <TouchableOpacity nativeID="btn-cancel-order" accessibilityRole="button" disabled={disabled || pending}
      accessibilityState={{ disabled: disabled || pending }} onPress={() => { setError(''); setOpen(true); if (draft) { draft.open = true; draft.error = ''; } }}
      style={[s.outline, (disabled || pending) && s.disabled]}>
      <Text style={s.dangerText}>Hủy đơn hàng</Text>
    </TouchableOpacity>
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={s.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.modalContainer}>
          <View accessibilityViewIsModal nativeID="cancel-order-dialog" style={s.dialog}>
            <Text accessibilityRole="header" style={s.title}>Xác nhận hủy đơn hàng</Text>
            <Text style={s.body}>Đơn hàng sẽ kết thúc sau khi máy chủ xác nhận. Bên còn lại sẽ nhận được cập nhật trạng thái.</Text>
            <View style={s.notice}>
              <Text style={s.noticeTitle}>{policy.fee === 0 ? 'Không mất phí hủy' : `Phí hủy dự kiến: ${policy.fee.toLocaleString('vi-VN')} ₫`}</Text>
              {policy.fee > 0 && <Text style={s.body}>Theo quy định hiện tại, hủy sau khi có thợ nhận ghi nhận phí bằng 20% giá dự kiến. Nếu phí thay đổi, bạn cần xác nhận lại.</Text>}
            </View>
            <Text style={s.label}>Lý do hủy đơn</Text>
            <TextInput accessibilityLabel="Lý do hủy đơn" value={reason} onChangeText={changeReason} editable={!pending}
              placeholder="Nhập lý do để bên còn lại được biết" placeholderTextColor={C.textMuted}
              multiline maxLength={500} textAlignVertical="top" style={s.input} />
            {error ? <Text accessibilityRole="alert" style={s.dangerText}>{error}</Text> : null}
            <TouchableOpacity nativeID="confirm-cancel-order" accessibilityRole="button" accessibilityLabel="Xác nhận hủy đơn"
              accessibilityState={{ busy: pending, disabled: pending || disabled || !reason.trim() }}
              disabled={pending || disabled || !reason.trim()} onPress={submit}
              style={[s.confirm, (pending || disabled || !reason.trim()) && s.disabled]}>
              <Text style={s.confirmText}>{pending ? 'Đang hủy đơn…' : 'Xác nhận hủy đơn'}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" disabled={pending} onPress={close} style={s.back}>
              <Text style={s.label}>Giữ lại đơn hàng</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  </>;
}
const styles = C => StyleSheet.create({
  outline: { minHeight: componentSize.touch, padding: spacing.md, marginVertical: spacing.sm, borderWidth: 1, borderColor: C.danger, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  dangerText: { ...typography.caption, color: C.danger, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: C.scrim },
  modalContainer: { flexGrow: 1, justifyContent: 'center', padding: spacing.section, paddingVertical: spacing.touch },
  dialog: { width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: C.surface, borderRadius: radius.card, padding: spacing.section, gap: spacing.md },
  title: { ...typography.section, color: C.text, fontWeight: '700' },
  body: { ...typography.caption, color: C.textSecondary },
  notice: { backgroundColor: C.warningBg, borderRadius: radius.control, padding: spacing.md, gap: spacing.sm },
  noticeTitle: { ...typography.label, color: C.warning },
  label: { ...typography.caption, color: C.text, fontWeight: '600' },
  input: { ...typography.body, minHeight: 100, padding: spacing.md, borderWidth: 1, borderColor: C.controlBorder, borderRadius: radius.control, color: C.text, backgroundColor: C.surface },
  confirm: { minHeight: componentSize.button || componentSize.input, padding: spacing.md, borderRadius: radius.control, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center' },
  confirmText: { ...typography.label, color: C.canvas },
  back: { minHeight: componentSize.touch, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.5 },
});

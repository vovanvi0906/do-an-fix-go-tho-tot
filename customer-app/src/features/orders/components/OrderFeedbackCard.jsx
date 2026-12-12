import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme';
import React, { useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { orderFeedbackService } from '../services/orderFeedbackService';

const categories = [['ORDER', 'Dịch vụ / thợ'], ['PAYMENT', 'Chi phí / thanh toán'], ['OTHER', 'Khác']];

export function OrderFeedbackCard({ order, disabled }) {
  const { colors: C } = useAppTheme();
  const s = React.useMemo(() => createStyles(C), [C]);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('ORDER');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(null);
  const lock = useRef(false);
  const request = useRef(null);
  const submit = async () => {
    if (lock.current || disabled) return;
    const title = subject.trim(), content = description.trim();
    if (title.length < 5 || title.length > 120) { setError('Tiêu đề cần từ 5 đến 120 ký tự.'); return; }
    if (content.length < 10 || content.length > 2000) { setError('Nội dung cần từ 10 đến 2000 ký tự.'); return; }
    const payload = { orderId: order.id, category, subject: title, description: content };
    const fingerprint = JSON.stringify(payload);
    if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, id: Crypto.randomUUID() };
    lock.current = true; setPending(true); setError('');
    try {
      const result = await orderFeedbackService.create({ ...payload, clientRequestId: request.current.id });
      if (!result?.ticket?.id || result.ticket.order?.id !== order.id)
        throw new Error('Chưa xác nhận được phản hồi. Vui lòng thử lại.');
      setSent(result.ticket); setOpen(false); setSubject(''); setDescription(''); request.current = null;
    } catch (err) {
      const message = err.response?.data?.message || err.message;
      setError(Array.isArray(message) ? message.join('\n') : message || 'Chưa gửi được phản hồi. Vui lòng thử lại.');
    } finally { lock.current = false; setPending(false); }
  };
  return <View nativeID="order-feedback-card" style={s.card}>
    <View style={s.heading}><Ionicons name="chatbubble-ellipses-outline" size={22} color={C.primary} /><Text style={s.title}>Phản hồi về đơn hàng</Text></View>
    <Text style={s.description}>Gửi trực tiếp đến admin FixGo, kèm đơn #{String(order.id).slice(0, 8).toUpperCase()} để được xem xét và hỗ trợ.</Text>
    {sent ? <View style={s.success}><Text accessibilityLiveRegion="polite" style={s.successText}>Đã gửi phản hồi · {sent.ticketCode || sent.id}</Text><Text style={s.description}>Phản hồi đã được chuyển vào mục Hỗ trợ của admin.</Text></View> : null}
    {open ? <>
      <Text style={s.label}>Nội dung liên quan</Text>
      <View style={s.categories}>{categories.map(([value, label]) => <TouchableOpacity key={value} accessibilityRole="radio" accessibilityState={{ selected: category === value }} disabled={pending} onPress={() => setCategory(value)} style={[s.chip, category === value && s.selectedChip]}><Text style={[s.chipText, category === value && { color: C.primary }]}>{label}</Text></TouchableOpacity>)}</View>
      <TextInput placeholderTextColor={C.textMuted} accessibilityLabel="Tiêu đề phản hồi" placeholder="Tiêu đề phản hồi" value={subject} onChangeText={setSubject} maxLength={120} editable={!pending} style={s.input} />
      <TextInput placeholderTextColor={C.textMuted} accessibilityLabel="Nội dung phản hồi theo đơn hàng" placeholder="Mô tả vấn đề hoặc góp ý của bạn…" value={description} onChangeText={setDescription} maxLength={2000} editable={!pending} multiline style={[s.input, s.textarea]} />
      <Text style={s.counter}>{description.length}/2000</Text>
      {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
      <TouchableOpacity nativeID="order-feedback-submit" accessibilityRole="button" disabled={pending || disabled} onPress={submit} style={[s.primary, (pending || disabled) && s.disabled]}><Text style={s.primaryText}>{pending ? 'Đang gửi…' : 'Gửi phản hồi đến admin'}</Text></TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" disabled={pending} onPress={() => setOpen(false)} style={s.cancel}><Text style={s.chipText}>Hủy</Text></TouchableOpacity>
    </> : <TouchableOpacity nativeID="order-feedback-open" accessibilityRole="button" onPress={() => { setOpen(true); setError(''); }} style={s.outline}><Text style={s.outlineText}>{sent ? 'Gửi phản hồi khác' : 'Gửi feedback về đơn hàng'}</Text></TouchableOpacity>}
    {disabled ? <Text style={s.error}>Kết nối lại để gửi phản hồi.</Text> : null}
  </View>;
}
const createStyles = C => StyleSheet.create({
  card: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, title: { flex: 1, fontSize: typography.body.fontSize, fontWeight: '700', color: C.textDark },
  description: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight, color: C.textSub }, label: { fontSize: typography.caption.fontSize, color: C.textBody, fontWeight: '600' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }, chip: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.card, borderWidth: 1, borderColor: C.border }, selectedChip: { backgroundColor: C.primaryLight, borderColor: C.primary }, chipText: { fontSize: typography.caption.fontSize, color: C.textSub, fontWeight: '600' },
  input: { padding: spacing.md, borderWidth: 1, borderColor: C.border, borderRadius: radius.control, backgroundColor: C.inputBg, color: C.textDark, fontSize: typography.caption.fontSize }, textarea: { minHeight: 110, textAlignVertical: 'top' }, counter: { color: C.textSub, fontSize: typography.caption.fontSize, textAlign: 'right' },
  primary: { minHeight: componentSize.input, borderRadius: radius.control, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', padding: spacing.md }, primaryText: { color: C.onPrimary, fontWeight: '700', fontSize: typography.caption.fontSize },
  outline: { minHeight: componentSize.touch, borderWidth: 1, borderColor: C.primaryLight, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', padding: spacing.md, backgroundColor: C.primaryLight }, outlineText: { color: C.primary, fontSize: typography.caption.fontSize, fontWeight: '700' },
  cancel: { minHeight: componentSize.touch, alignItems: 'center', justifyContent: 'center' }, error: { color: C.amber, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight }, disabled: { opacity: 0.5 },
  success: { backgroundColor: C.emeraldLight, borderRadius: radius.control, padding: spacing.md, gap: spacing.xs }, successText: { color: C.emerald, fontWeight: '700', fontSize: typography.caption.fontSize },
});

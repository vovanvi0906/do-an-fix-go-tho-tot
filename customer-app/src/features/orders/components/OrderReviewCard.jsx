import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React, { useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { orderService } from '../../../services/api/orderService';

const LABELS = ['', 'Rất không hài lòng', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'];

export function OrderReviewCard({ order, disabled = false, onSaved }) {
  const { colors: C } = useAppTheme();
  const [saved, setSaved] = useState(null);
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const review = saved || order.review;
  if (!['COMPLETED', 'PAID'].includes(order.status) || !(order.workerId || order.worker?.id)) return null;
  const readonly = Boolean(review) && !editing;
  const selected = readonly ? review.rating : rating;
  const submit = async () => {
    if (lock.current || disabled || rating < 1) return;
    lock.current = true; setPending(true); setError('');
    try {
      const response = await orderService.reviewOrder(order.id, { rating, comment: comment.trim() });
      const result = (response?.data || response)?.review;
      if (!result?.id || result.orderId !== order.id || result.rating !== rating) throw new Error('Chưa xác nhận được đánh giá. Vui lòng thử lại.');
      setSaved(result); setEditing(false);
      // A refresh failure must not turn a persisted review into a submission error.
      void Promise.resolve().then(() => onSaved?.()).catch(() => {});
    } catch (err) {
      setError(err.message || 'Chưa gửi được đánh giá. Vui lòng thử lại.');
    } finally { lock.current = false; setPending(false); }
  };
  return <View nativeID="order-review-card" style={{ backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: C.textDark, fontSize: typography.section.fontSize, fontWeight: '700' }}>{readonly ? 'Đánh giá của bạn' : 'Đánh giá thợ'}</Text>
    <Text style={{ color: C.textSub, lineHeight: typography.caption.lineHeight }}>{readonly ? 'Cảm ơn bạn đã chia sẻ trải nghiệm.' : `Bạn hài lòng với ${order.worker?.fullName || order.worker?.user?.name || 'thợ FixGo'} chứ?`}</Text>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {[1, 2, 3, 4, 5].map(value => <TouchableOpacity key={value} accessibilityRole="radio" accessibilityLabel={`${value} sao`}
        accessibilityState={{ selected: selected === value, disabled: readonly || pending || disabled }} disabled={readonly || pending || disabled}
        onPress={() => { setRating(value); setError(''); }} style={{ minWidth: componentSize.touch, minHeight: componentSize.touch, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={value <= selected ? 'star' : 'star-outline'} size={32} color={value <= selected ? C.warning : C.textMuted} />
      </TouchableOpacity>)}
    </View>
    <Text accessibilityLiveRegion="polite" style={{ color: C.textSub, textAlign: 'center' }}>{LABELS[selected] || 'Chọn từ 1 đến 5 sao'}</Text>
    {readonly ? <>
      {review.comment ? <Text style={{ color: C.textBody, lineHeight: typography.body.lineHeight }}>{review.comment}</Text> : null}
      <Text accessibilityLiveRegion="polite" style={{ color: C.emerald, fontWeight: '600' }}>Đã gửi đánh giá · {review.rating}/5 sao</Text>
      <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={() => { setRating(review.rating); setComment(review.comment || ''); setEditing(true); }} style={{ paddingVertical: spacing.md }}><Text style={{ color: C.primary }}>Chỉnh sửa đánh giá</Text></TouchableOpacity>
    </> : <>
      <TextInput accessibilityLabel="Nhận xét về thợ" placeholder="Chia sẻ về tay nghề, thái độ phục vụ… (không bắt buộc)" placeholderTextColor={C.textMuted}
        value={comment} onChangeText={setComment} multiline maxLength={1000} editable={!pending && !disabled}
        style={{ minHeight: 100, textAlignVertical: 'top', padding: spacing.md, borderRadius: radius.control, borderWidth: 1, borderColor: C.border, backgroundColor: C.inputBg, color: C.textDark }} />
      {error ? <Text accessibilityRole="alert" style={{ color: C.danger }}>{error}</Text> : null}
      <TouchableOpacity accessibilityRole="button" disabled={!rating || pending || disabled} onPress={submit}
        style={{ minHeight: componentSize.input, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control, backgroundColor: C.primary, opacity: !rating || pending || disabled ? 0.5 : 1 }}>
        {pending ? <ActivityIndicator accessibilityLabel="Đang gửi đánh giá" color={C.onPrimary} /> : <Text style={{ color: C.onPrimary, fontWeight: '700' }}>{review ? 'Lưu đánh giá' : 'Gửi đánh giá'}</Text>}
      </TouchableOpacity>
    </>}
    {disabled ? <Text style={{ color: C.textSub }}>Kết nối lại và tải trạng thái đơn để gửi đánh giá.</Text> : null}
  </View>;
}

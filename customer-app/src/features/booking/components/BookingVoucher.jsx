import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { Button } from '../../../components/ui/Button';
import { voucherService } from '../../../services/api/voucherService';
import { spacing, typography, radius } from '../../../theme/tokens';

export default function BookingVoucher({ serviceId, basePrice, initialCode, onCodeChange = () => {} }) {
  const { colors: C } = useAppTheme();
  const [code, setCode] = useState(initialCode || ''), [quote, setQuote] = useState(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const onChangeRef = useRef(onCodeChange); onChangeRef.current = onCodeChange;
  useEffect(() => {
    generation.current += 1; setQuote(null); setError(''); setBusy(false); onChangeRef.current('');
    return () => { generation.current += 1; };
  }, [serviceId, basePrice]);
  const clear = () => { generation.current += 1; setQuote(null); setError(''); setBusy(false); onChangeRef.current(''); };
  const apply = async () => {
    if (busy) return;
    if (!code.trim()) { setError('Vui lòng nhập mã voucher.'); return; }
    const request = ++generation.current;
    setBusy(true); setError(''); setQuote(null); onChangeRef.current('');
    try {
      const result = await voucherService.preview(code, serviceId);
      if (request === generation.current) { setQuote(result); onChangeRef.current(result.code); }
    } catch (err) { if (request === generation.current) setError(err.message); }
    finally { if (request === generation.current) setBusy(false); }
  };
  const money = value => Number(value).toLocaleString('vi-VN') + ' đ';
  return <View style={{ borderWidth: 1, borderColor: C.border, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md, backgroundColor: C.surface }}>
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Ionicons name="ticket-outline" size={20} color={C.brand} /><Text style={[typography.label, { color: C.text }]}>Mã ưu đãi</Text></View>
    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
      <TextInput accessibilityLabel="Mã voucher" value={code} autoCapitalize="characters" maxLength={40} placeholder="Nhập mã voucher" placeholderTextColor={C.textMuted}
        onChangeText={value => { setCode(value.toUpperCase()); clear(); }}
        style={[typography.body, { flex: 1, minHeight: 52, borderWidth: 1, borderRadius: radius.control, borderColor: C.controlBorder, paddingHorizontal: 12, color: C.text }]} />
      <Button onPress={apply} disabled={!serviceId || busy} loading={busy}>Áp dụng</Button>
    </View>
    {!!error && <Text accessibilityRole="alert" style={[typography.caption, { color: C.danger }]}>{error}</Text>}
    {quote && <View style={{ padding: 12, gap: 6, borderRadius: 12, backgroundColor: C.successBg }}>
      <Text style={[typography.label, { color: C.success }]}>Giảm {money(quote.discountAmount)} · {quote.code}</Text>
      <Text style={[typography.body, { color: C.text }]}>Tạm thanh toán: {money(quote.payableAmount)}</Text>
      <Text style={[typography.caption, { color: C.textSecondary }]}>FixGo tài trợ. Mã được kiểm tra lại khi tạo đơn.</Text>
      <Text style={[typography.caption, { color: C.textSecondary }]}>Mức giảm chốt khi tạo đơn, không tăng theo chi phí phát sinh.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Bỏ áp dụng voucher" onPress={clear} style={{ paddingVertical: 8 }}><Text style={{ color: C.brand }}>Bỏ áp dụng</Text></Pressable>
    </View>}
  </View>;
}

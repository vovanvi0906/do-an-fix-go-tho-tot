import React, { useEffect, useState } from 'react';
import { Image, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Copy, Share2, XCircle } from 'lucide-react-native';
import { money, useWorkerUI } from '../workbench/WorkerUI';
import { buildVietQrUrl } from './wallet.constants';

export function WalletPendingQrBox({ request, onCancel, cancelling }) {
  const { C } = useWorkerUI();
  const [qrFailed, setQrFailed] = useState(false);
  useEffect(() => { setQrFailed(false); }, [request?.id]);

  const bank = request?.platformBankAccount;
  if (!bank) return null;
  const qrUrl = buildVietQrUrl(bank, request.amount, request.transferCode);
  const shareTransferInfo = () => {
    Share.share({
      message: `Chuyển khoản nạp ví FixGo\nNgân hàng: ${bank.bankName}\nSố TK: ${bank.accountNumber}\nChủ TK: ${bank.holderName}\nSố tiền: ${money(request.amount)}\nNội dung CK: ${request.transferCode}`,
    }).catch(() => {});
  };

  return (
    <View style={s.wrap}>
      <View style={[s.infoCard, { backgroundColor: C.bg, borderColor: C.line }]}>
        <Text selectable style={[s.bankLine, { color: C.ink }]}>
          {bank.bankName} · {bank.accountNumber}
        </Text>
        <Text style={[s.muted, { color: C.muted }]}>Chủ TK: {bank.holderName}</Text>
        <View style={[s.codeBox, { backgroundColor: C.mint, borderColor: C.primary }]}>
          <View style={s.codeMeta}>
            <Text style={[s.codeLabel, { color: C.muted }]}>Nội dung chuyển khoản (bắt buộc):</Text>
            <Text selectable style={[s.code, { color: C.green }]}>{request.transferCode}</Text>
          </View>
          <Copy size={16} color={C.green} />
        </View>
      </View>
      {qrUrl && !qrFailed ? (
        <View style={s.qrOuter}>
          <View style={[s.qrWrap, { borderColor: C.line }]}>
            <Image source={{ uri: qrUrl }} style={s.qr} resizeMode="contain" onError={() => setQrFailed(true)} />
          </View>
          <Text style={[s.qrHint, { color: C.muted }]}>Quét VietQR để tự điền số tiền & nội dung CK</Text>
        </View>
      ) : null}
      <View style={s.btnRow}>
        <TouchableOpacity accessibilityRole="button" onPress={shareTransferInfo} style={[s.actionBtn, { backgroundColor: C.mint }]}>
          <Share2 size={15} color={C.green} />
          <Text style={[s.actionText, { color: C.green }]}>Chia sẻ / Sao chép thông tin CK</Text>
        </TouchableOpacity>
        {onCancel ? (
          <TouchableOpacity accessibilityRole="button" disabled={cancelling} onPress={() => onCancel(request)} style={[s.cancelBtn, { borderColor: C.line }]}>
            <XCircle size={15} color={C.error} />
            <Text style={[s.actionText, { color: C.error }]}>
              {cancelling ? 'Đang hủy yêu cầu…' : 'Hủy yêu cầu nạp'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 12 },
  infoCard: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 6 },
  bankLine: { fontSize: 14, fontWeight: '700' },
  muted: { fontSize: 12.5, lineHeight: 18 },
  codeBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 4, padding: 10, borderRadius: 12, borderWidth: 1 },
  codeMeta: { flex: 1, gap: 2 },
  codeLabel: { fontSize: 11, fontWeight: '600' },
  code: { fontSize: 15, fontWeight: '800', letterSpacing: 0.4 },
  qrOuter: { alignItems: 'center', gap: 6 },
  qrWrap: { padding: 8, borderRadius: 16, borderWidth: 1, backgroundColor: '#FFFFFF' },
  qr: { width: 176, height: 176 },
  qrHint: { fontSize: 11.5 },
  btnRow: { gap: 8 },
  actionBtn: { minHeight: 42, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  cancelBtn: { minHeight: 42, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  actionText: { fontSize: 13, fontWeight: '700' },
});

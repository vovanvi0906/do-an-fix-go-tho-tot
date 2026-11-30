import React, { useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useAppTheme } from '../../theme';

const messages = {
  disabled: 'Phân tích dấu hiệu lỗi từ ảnh hiện chưa được bật. Bạn vẫn có thể xác nhận thiết bị và mô tả tình trạng để tìm dịch vụ.',
  unavailable: 'Chưa thể phân tích dấu hiệu lỗi trong ảnh lúc này. Hãy mô tả tình trạng hoặc chọn dịch vụ thủ công.',
  no_evidence: 'AI chưa tìm thấy dấu hiệu đủ rõ để đề xuất dịch vụ từ ảnh. Điều này không có nghĩa thiết bị không có lỗi.',
  no_approved_match: 'Chưa có dịch vụ phù hợp được xác nhận cho dấu hiệu AI tìm thấy. Hãy bổ sung tình trạng hoặc chọn thủ công.',
};
const validBox = b => Array.isArray(b?.xyxy) && b.xyxy.length === 4 && b.xyxy.every(n => Number.isFinite(n) && n >= 0 && n <= 1) && b.xyxy[2] > b.xyxy[0] && b.xyxy[3] > b.xyxy[1];

export default function VisualAnalysisSummary({ result, imageUri }) {
  const { colors } = useAppTheme();
  const [imageSize, setImageSize] = useState(null);
  const [width, setWidth] = useState(0);
  const [showBoxes, setShowBoxes] = useState(true);
  const [failed, setFailed] = useState(false);
  const [dismissed, setDismissed] = useState(new Set());
  const status = result?.visualAnalysisStatus;
  const raw = result?.observableAnalysis;
  const allProposals = raw?.status === 'proposed' && raw?.labelStatus === 'AI_UNVERIFIED' && Array.isArray(raw.proposals) ? raw.proposals.filter(p => validBox(p) && typeof p.name === 'string') : [];
  const identity = `${imageUri || result?.imageUrl || ''}|${result?.requestId || raw?.releaseSha256 || raw?.modelVersion || ''}`;
  const dismissalKey = p => `${identity}|${p.code || p.name}`;
  const proposals = allProposals.filter(p => !dismissed.has(dismissalKey(p)));
  const dismissedCount = new Set(allProposals.filter(p => dismissed.has(dismissalKey(p))).map(p => p.code || p.name)).size;
  const proposalGroups = [...new Map(proposals.map(p => [p.code || p.name, p])).values()];
  const hasRaw = raw && raw.status !== 'disabled';
  if (!status && !hasRaw) return null;
  const suggestions = status === 'suggestions' ? result?.visualServiceSuggestions || [] : [];
  const signs = [...new Set([...suggestions.flatMap(s => (s.visualEvidence || []).map(e => e.name).filter(Boolean)), ...(status === 'no_approved_match' ? result.observableSigns || [] : [])])];
  const boxes = [...new Map([...suggestions.flatMap(s => (s.visualEvidence || []).flatMap(e => (e.boxes || []).filter(validBox).map(b => ({ ...b, name: e.name })))), ...proposals.map(p => ({ ...p, name: `Nghi: ${p.name}` }))].map(b => [`${b.name}:${b.xyxy.join(',')}`, b])).values()].slice(0, 30);
  const message = suggestions.length ? 'Đây là gợi ý từ ảnh, cần bạn xác nhận và thợ kiểm tra thực tế.' : raw?.contextStatus === 'unsupported_category' ? 'Chưa có mô hình dấu hiệu phù hợp cho nhóm dịch vụ này. Bạn mô tả tình trạng hoặc chọn dịch vụ thủ công.' : proposals.length ? 'AI đã khoanh dấu hiệu nghi ngờ. Bạn kiểm tra lại ảnh và mô tả tình trạng trước khi chọn dịch vụ.' : dismissedCount ? 'Bạn đã bỏ các gợi ý chưa đúng. Xác nhận thiết bị rồi chọn tình trạng bạn thực sự quan sát được bên dưới.' : hasRaw && raw.status === 'no_detection' ? messages.no_evidence : hasRaw && raw.status === 'unavailable' ? messages.unavailable : messages[status];
  const height = 240;
  const scale = imageSize && width ? Math.min(width / imageSize.width, height / imageSize.height) : 0;
  const left = imageSize ? (width - imageSize.width * scale) / 2 : 0;
  const top = imageSize ? (height - imageSize.height * scale) / 2 : 0;

  return (
    <View nativeID="visual-analysis-summary" style={[styles.card, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.textDark }]}>Dấu hiệu trong ảnh</Text>
      <Text style={[styles.msgText, { color: colors.textSub }]}>{message || 'Đây là gợi ý từ ảnh, cần bạn xác nhận và thợ kiểm tra thực tế.'}</Text>
      {!!signs.length && <Text style={[styles.signs, { color: colors.amber }]}>{signs.join(' · ')}</Text>}
      {!!proposals.length && <Text style={[styles.signs, { color: colors.amber }]}>Dấu hiệu AI nghi ngờ: {[...new Set(proposals.map(p => p.name))].join(' · ')}</Text>}
      {proposals.some(p => p.geometryType === 'device_context') && <Text style={[styles.helperText, { color: colors.textSub }]}>Một số khung bao thiết bị có dấu hiệu, chưa khoanh riêng vùng hỏng.</Text>}
      {!!raw?.degradedModels?.length && <Text style={[styles.helperText, { color: colors.textSub }]}>Một phần phân tích chưa chạy được. Bạn có thể thử lại hoặc mô tả thêm tình trạng.</Text>}

      {!!imageUri && (
        <View style={[styles.imageFrame, { height, borderColor: colors.border }]} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
          <Image
            accessibilityLabel="Ảnh khách hàng gửi để phân tích"
            source={{ uri: imageUri }}
            resizeMode="contain"
            style={StyleSheet.absoluteFillObject}
            onLoad={e => { const { width: w, height: h } = e.nativeEvent.source; if (w > 0 && h > 0) setImageSize({ width: w, height: h }); }}
            onError={() => setFailed(true)}
          />
          {!failed && showBoxes && !!scale && boxes.map((b, i) => (
            <View key={i} pointerEvents="none" testID="visual-evidence-box" style={{ position: 'absolute', left: left + b.xyxy[0] * imageSize.width * scale, top: top + b.xyxy[1] * imageSize.height * scale, width: (b.xyxy[2] - b.xyxy[0]) * imageSize.width * scale, height: (b.xyxy[3] - b.xyxy[1]) * imageSize.height * scale, borderWidth: 2, borderColor: '#F97316', borderRadius: 4 }}>
              <Text numberOfLines={1} style={styles.boxLabel}>{b.name}</Text>
            </View>
          ))}
          {failed && <View style={styles.failedWrap}><Text style={{ color: '#CBD5E1', fontSize: 12.5 }}>Không tải được ảnh xem trước. Bạn có thể chọn lại ảnh.</Text></View>}
        </View>
      )}

      {!!boxes.length && !failed && (
        <Pressable accessibilityRole="button" onPress={() => setShowBoxes(v => !v)} style={styles.linkBtn}>
          <Text style={[styles.linkText, { color: colors.primary }]}>{showBoxes ? 'Ẩn khung dấu hiệu' : 'Hiện khung dấu hiệu'}</Text>
        </Pressable>
      )}
      {proposalGroups.map(p => (
        <View key={p.code || p.name} style={styles.proposalRow}>
          <Text style={{ flex: 1, color: colors.textDark, fontSize: 13 }}>{p.name}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Bỏ gợi ý ${p.name}`} onPress={() => setDismissed(prev => new Set([...prev, dismissalKey(p)]))} style={[styles.dismissBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            <Text style={{ color: colors.textSub, fontSize: 12, fontWeight: '600' }}>Không đúng</Text>
          </Pressable>
        </View>
      ))}
      {!!dismissedCount && (
        <Pressable accessibilityRole="button" onPress={() => setDismissed(prev => new Set([...prev].filter(key => !key.startsWith(`${identity}|`))))} style={styles.linkBtn}>
          <Text style={[styles.linkText, { color: colors.primary }]}>Hoàn tác bỏ gợi ý ({dismissedCount})</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, borderWidth: 1, borderRadius: 16, gap: 6 },
  title: { fontSize: 14, fontWeight: '800' },
  msgText: { fontSize: 12.5, lineHeight: 18 },
  signs: { marginTop: 2, fontSize: 12.5, fontWeight: '700' },
  helperText: { marginTop: 2, fontSize: 12 },
  imageFrame: { marginTop: 6, overflow: 'hidden', backgroundColor: '#09111E', borderRadius: 14, borderWidth: 1 },
  box: { position: 'absolute', borderWidth: 2, borderColor: '#F97316', borderRadius: 4 },
  boxLabel: { backgroundColor: 'rgba(15,23,42,0.85)', color: '#FDBA74', fontSize: 11, fontWeight: '700', paddingHorizontal: 4 },
  failedWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12 },
  linkBtn: { paddingVertical: 8 },
  linkText: { fontSize: 12.5, fontWeight: '700' },
  proposalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 4 },
  dismissBtn: { paddingHorizontal: 10, paddingVertical: 7, borderWidth: 1, borderRadius: 8 },
});

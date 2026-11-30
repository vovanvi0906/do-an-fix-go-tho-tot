import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import ServiceCatalogModal from './ServiceCatalogModal';
import { useAppTheme } from '../../theme';

export default function ServiceRecommendationSection({ suggestedServices, targetId, categoryId, targetName, onSelectService, busy }) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const renderService = (svc, manual = false) => (
    <Pressable
      key={svc.id}
      nativeID={`diagnosis-choice-${svc.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Chọn dịch vụ ${svc.name}`}
      disabled={busy}
      onPress={() => { setOpen(false); onSelectService(svc.id, { manual }); }}
      style={({ pressed }) => [st.card, { backgroundColor: pressed ? colors.primaryLight : colors.surface, borderColor: pressed ? colors.primary : colors.border, opacity: busy ? 0.6 : 1 }]}
    >
      <View style={st.cardRow}>
        <View style={st.cardInfo}>
          <Text style={[st.name, { color: colors.textDark }]}>{svc.name}</Text>
          <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>
            {svc.basePrice == null ? 'Thợ báo giá sau kiểm tra' : `Từ ${Number(svc.basePrice).toLocaleString('vi-VN')} đ / ${svc.unit || 'lần'}`}
          </Text>
          {!!svc.description && <Text numberOfLines={2} style={{ color: colors.textSub, fontSize: 12, lineHeight: 17 }}>{svc.description}</Text>}
          {!!svc.reason && <Text style={{ color: colors.textSub, fontSize: 12 }}>{svc.reason}</Text>}
        </View>
        <View style={[st.chooseBadge, { backgroundColor: colors.primaryDeep }]}>
          <Text style={st.chooseText}>Chọn ›</Text>
        </View>
      </View>
    </Pressable>
  );

  const top = (suggestedServices || []).filter(s => s.targetId === targetId).slice(0, 3);
  return (
    <View nativeID="service-recommendation-section" style={st.wrap}>
      {!!top.length && <Text style={[st.title, { color: colors.textDark }]}>Chọn dịch vụ phù hợp</Text>}
      {top.map(svc => renderService(svc))}
      {!top.length && <Text style={{ color: colors.textSub, fontSize: 12.5 }}>Chưa có gợi ý phù hợp. Bạn có thể chọn dịch vụ thủ công cho thiết bị này.</Text>}
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => setOpen(true)} style={({ pressed }) => [st.actionBtn, { borderColor: colors.primary, backgroundColor: colors.primaryLight, opacity: pressed || busy ? 0.7 : 1 }]}>
        <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>Xem tất cả dịch vụ</Text>
        <Text style={{ color: colors.primary, fontSize: 20 }}>→</Text>
      </Pressable>
      <ServiceCatalogModal key={`${categoryId}:${targetId}`} visible={open} targetId={targetId} categoryId={categoryId} targetName={targetName} onClose={() => setOpen(false)} onSelectService={onSelectService} busy={busy} />
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { gap: 8, marginTop: 4 },
  title: { fontSize: 13.5, fontWeight: '700' },
  card: { padding: 13, borderWidth: 1, borderRadius: 14, gap: 4 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardInfo: { flex: 1, gap: 5 },
  chooseBadge: { minHeight: 42, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  chooseText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  name: { fontSize: 14.5, fontWeight: '700' },
  actionBtn: { minHeight: 48, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

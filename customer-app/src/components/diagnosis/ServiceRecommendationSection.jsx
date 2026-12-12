import { componentSize, radius, spacing, typography } from '../../theme/tokens';
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
      <Text style={[st.name, { color: colors.textDark }]}>{svc.name}</Text>
      {!!svc.description && <Text numberOfLines={2} style={[st.description, { color: colors.textSub }]}>{svc.description}</Text>}
      {!!svc.reason && <Text style={[st.description, { color: colors.textSub }]}>{svc.reason}</Text>}
      <View style={[st.cardFooter, { borderTopColor: colors.border }]}>
        <View style={st.priceInfo}>
          <Text style={[st.priceLabel, { color: colors.textMuted }]}>Giá tham khảo</Text>
          <Text style={[st.price, { color: colors.primary }]}>
            {svc.basePrice == null ? 'Báo giá sau kiểm tra' : `Từ ${Number(svc.basePrice).toLocaleString('vi-VN')} đ`}
            {svc.basePrice != null && <Text style={[st.unit, { color: colors.textMuted }]}> / {svc.unit || 'lần'}</Text>}
          </Text>
        </View>
        <View style={[st.chooseBadge, { backgroundColor: colors.primaryLight }]}>
          <Text style={[st.chooseText, { color: colors.primary }]}>Chọn</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.primary} />
        </View>
      </View>
    </Pressable>
  );

  const top = (suggestedServices || []).filter(s => s.targetId === targetId);
  return (
    <View nativeID="service-recommendation-section" style={st.wrap}>
      {!!top.length && <View style={st.sectionHeader}>
        <View style={st.sectionInfo}>
          <Text accessibilityRole="header" style={[st.title, { color: colors.textDark }]}>Dịch vụ phù hợp</Text>
          <Text style={[st.description, { color: colors.textMuted }]}>Chọn dịch vụ bạn cần hỗ trợ</Text>
        </View>
        <View style={[st.countBadge, { backgroundColor: colors.surfaceMuted }]}>
          <Text style={{ color: colors.textSub, fontSize: 12, fontWeight: '600' }}>{top.length}</Text>
        </View>
      </View>}
      {top.map(svc => renderService(svc))}
      {!top.length && <Text style={{ color: colors.textSub, fontSize: typography.caption.fontSize }}>Đối tượng này chưa có dịch vụ đang hoạt động.</Text>}
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => setOpen(true)} style={({ pressed }) => [st.actionBtn, { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed || busy ? 0.7 : 1 }]}>
        <Text style={{ color: colors.primary, fontWeight: '700', fontSize: typography.caption.fontSize }}>Xem tất cả dịch vụ</Text>
        <Text style={{ color: colors.primary, fontSize: typography.section.fontSize }}>→</Text>
      </Pressable>
      <ServiceCatalogModal key={`${categoryId}:${targetId}`} visible={open} targetId={targetId} categoryId={categoryId} targetName={targetName} onClose={() => setOpen(false)} onSelectService={onSelectService} busy={busy} />
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { gap: spacing.md, marginTop: spacing.xs },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  sectionInfo: { flex: 1, gap: spacing.xs },
  title: { fontSize: typography.label.fontSize, lineHeight: typography.label.lineHeight, fontWeight: '700' },
  countBadge: { minWidth: 28, minHeight: 28, paddingHorizontal: spacing.sm, borderRadius: radius.compact, alignItems: 'center', justifyContent: 'center' },
  card: { padding: spacing.lg, borderWidth: 1, borderRadius: radius.card, gap: spacing.sm },
  description: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  cardFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md, marginTop: spacing.xs },
  priceInfo: { flexShrink: 1, gap: 2 },
  priceLabel: { fontSize: 11, lineHeight: 16 },
  price: { fontSize: typography.label.fontSize, lineHeight: typography.label.lineHeight, fontWeight: '700' },
  unit: { fontSize: typography.caption.fontSize, fontWeight: '400' },
  chooseBadge: { minHeight: componentSize.touch, flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  chooseText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  name: { fontSize: typography.label.fontSize, lineHeight: typography.label.lineHeight, fontWeight: '700' },
  actionBtn: { minHeight: componentSize.touch, paddingHorizontal: spacing.lg, borderRadius: radius.control, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

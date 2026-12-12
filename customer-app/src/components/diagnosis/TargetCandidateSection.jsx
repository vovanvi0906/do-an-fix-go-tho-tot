import { componentSize, radius, spacing, typography } from '../../theme/tokens';
import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../theme';

const searchable = value => String(value || '').toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

export default function TargetCandidateSection({ result, onSelectTarget, busy }) {
  const { colors } = useAppTheme();
  const [showPicker, setShowPicker] = useState(false);
  const [query, setQuery] = useState('');
  const available = (result?.availableTargets || []).filter(t => searchable(`${t.name} ${t.slug || ''}`).includes(searchable(query.trim())));
  const confirmed = !!result?.target?.id;
  const accent = colors.primary;
  const target = confirmed ? { targetId: result.target.id, targetName: result.target.name } : result?.suggestedTargetName ? { targetId: result.suggestedTargetId, targetName: result.suggestedTargetName } : null;

  return (
    <View nativeID="target-candidate-section" style={s.wrap}>
      {target && !showPicker && (
        <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.deviceRow}>
            <View style={[s.deviceIcon, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="cube-outline" size={22} color={accent} />
            </View>
            <View style={s.deviceInfo}>
              <Text style={[s.eyebrow, { color: colors.textMuted }]}>{confirmed ? 'THIẾT BỊ ĐÃ CHỌN' : 'THIẾT BỊ AI GỢI Ý'}</Text>
              <Text style={[s.targetName, { color: colors.textDark }]}>{target.targetName}</Text>
            </View>
          </View>
          <View style={[s.btnRow, { borderTopColor: colors.border }]}>
            {confirmed ? (
              <View accessibilityLiveRegion="polite" style={[s.statusBadge, { backgroundColor: colors.successBg }]}>
                <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                <Text style={[s.confirmText, { color: colors.success }]}>Đã xác nhận</Text>
              </View>
            ) : (
              <Pressable nativeID="btn-confirm-target" accessibilityRole="button" accessibilityState={{ disabled: !!busy, busy: !!busy }} disabled={busy} onPress={() => onSelectTarget(target.targetId)} style={[s.confirmBtn, { backgroundColor: accent, opacity: busy ? 0.7 : 1 }]}>
                {busy && <ActivityIndicator size="small" color={colors.onBrand} />}
                <Text style={[s.confirmText, { color: colors.onBrand }]}>{busy ? 'Đang xác nhận...' : 'Đúng thiết bị này'}</Text>
              </Pressable>
            )}
            <Pressable
              nativeID="btn-change-target"
              accessibilityRole="button"
              accessibilityState={{ disabled: !!busy }}
              disabled={busy}
              onPress={() => { setQuery(''); setShowPicker(true); }}
              style={({ pressed }) => [s.changeBtn, { opacity: busy ? 0.5 : pressed ? 0.7 : 1 }]}
            >
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: typography.caption.fontSize }}>{confirmed ? 'Đổi thiết bị' : 'Không đúng thiết bị'}</Text>
            </Pressable>
          </View>
        </View>
      )}

      {(showPicker || !target) && (
        <View style={[s.pickerCard, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          {!target && !!result?.aiTargetOptions?.length && (
            <View nativeID="ai-target-options" style={{ gap: spacing.xs, marginBottom: spacing.xs }}>
              <Text style={[s.sectionTitle, { color: colors.textDark }]}>AI chưa chắc chắn. Ảnh có thể là một trong các thiết bị sau:</Text>
              {result.aiTargetOptions.map((t) => (
                <Pressable key={t.id} nativeID={`ai-target-option-${t.id}`} disabled={busy} onPress={() => { setShowPicker(false); onSelectTarget(t.id); }} style={[s.optionCard, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}>
                  <Text style={[s.optionTitle, { color: colors.textDark }]}>{t.name}</Text>
                </Pressable>
              ))}
              <Text style={{ color: colors.textSub, fontSize: typography.caption.fontSize }}>Không đúng? Tìm thiết bị khác bên dưới.</Text>
            </View>
          )}
          <Text style={[s.sectionTitle, { color: colors.textDark }]}>Chọn thiết bị chính xác:</Text>
          <TextInput
            accessibilityLabel="Tìm thiết bị"
            placeholder="Gõ tên thiết bị, có hoặc không dấu"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
            editable={!busy}
            style={[s.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textDark }]}
          />
          {!available.length && <Text style={{ color: colors.textSub, fontSize: typography.caption.fontSize }}>Không tìm thấy thiết bị phù hợp. Bạn có thể đổi danh mục bên dưới.</Text>}
          {available.map((t) => (
            <Pressable key={t.id} nativeID={`target-choice-${t.id}`} disabled={busy} onPress={() => { setShowPicker(false); onSelectTarget(t.id); }} style={[s.itemPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ color: colors.textDark, fontSize: typography.caption.fontSize, fontWeight: '600' }}>{t.name}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: spacing.sm },
  card: { padding: spacing.lg, borderRadius: radius.card, borderWidth: 1, gap: spacing.md },
  deviceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  deviceIcon: { width: 44, height: 44, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  deviceInfo: { flex: 1, gap: spacing.xs },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: radius.compact },
  eyebrow: { fontSize: 10, lineHeight: 16, letterSpacing: 0.8, fontWeight: '700' },
  targetName: { fontSize: typography.section.fontSize, lineHeight: typography.section.lineHeight, fontWeight: '700' },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm },
  confirmBtn: { minHeight: componentSize.touch, paddingHorizontal: spacing.md, flexDirection: 'row', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.sm, borderRadius: radius.control, alignItems: 'center' },
  confirmText: { fontWeight: '700', fontSize: typography.caption.fontSize },
  changeBtn: { minHeight: componentSize.touch, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.control, alignItems: 'center' },
  pickerCard: { padding: spacing.md, borderRadius: radius.card, borderWidth: 1, gap: spacing.sm },
  sectionTitle: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  optionCard: { minHeight: componentSize.touch, justifyContent: 'center', padding: spacing.md, borderRadius: radius.control, borderWidth: 1 },
  optionTitle: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  input: { minHeight: componentSize.input, fontSize: typography.caption.fontSize, padding: spacing.md, borderWidth: 1, borderRadius: radius.control },
  itemPill: { minHeight: componentSize.touch, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderRadius: radius.control, borderWidth: 1 },
});

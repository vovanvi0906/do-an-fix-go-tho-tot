import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, ActivityIndicator, StyleSheet } from 'react-native';
import { useAppTheme } from '../../theme';

const searchable = value => String(value || '').toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

export default function TargetCandidateSection({ result, onSelectTarget, busy }) {
  const { colors, isDark } = useAppTheme();
  const [showPicker, setShowPicker] = useState(false);
  const [query, setQuery] = useState('');
  const available = (result?.availableTargets || []).filter(t => searchable(`${t.name} ${t.slug || ''}`).includes(searchable(query.trim())));
  const confirmed = !!result?.target?.id;
  const accent = colors.primary;
  const target = confirmed ? { targetId: result.target.id, targetName: result.target.name } : result?.suggestedTargetName ? { targetId: result.suggestedTargetId, targetName: result.suggestedTargetName } : null;

  return (
    <View nativeID="target-candidate-section" style={s.wrap}>
      {target && !showPicker && (
        <View style={[s.card, { backgroundColor: confirmed ? (isDark ? '#192E2B' : '#EFF8F3') : colors.primaryLight, borderColor: confirmed ? (isDark ? '#35574B' : '#BDDCCB') : accent }]}>
          <Text style={[s.eyebrow, { color: confirmed ? colors.emerald : accent }]}>
            {confirmed ? '✓ Đã xác nhận thiết bị:' : 'AI gợi ý thiết bị (cần xác nhận):'}
          </Text>
          <Text style={[s.targetName, { color: colors.textDark }]}>{target.targetName}</Text>
          <View style={s.btnRow}>
            <Pressable nativeID="btn-confirm-target" accessibilityRole="button" accessibilityState={{ disabled: busy || confirmed, busy: busy && !confirmed }} disabled={busy || confirmed} onPress={() => onSelectTarget(target.targetId)} style={[s.confirmBtn, { backgroundColor: confirmed ? (isDark ? '#16634F' : '#167658') : accent, borderWidth: confirmed ? 1 : 0, borderColor: confirmed ? (isDark ? '#2E8A70' : '#116448') : colors.border, opacity: busy && !confirmed ? 0.7 : 1 }]}>
              {busy && !confirmed && <ActivityIndicator size="small" color="#FFFFFF" />}
              <Text style={s.confirmText}>{confirmed ? '✓ Đã xác nhận' : busy ? 'Đang xác nhận...' : 'Đúng thiết bị này'}</Text>
            </Pressable>
            <Pressable
              nativeID="btn-change-target"
              disabled={busy}
              onPress={() => { setQuery(''); setShowPicker(true); }}
              style={[s.changeBtn, { backgroundColor: confirmed ? colors.primaryLight : isDark ? colors.surface : '#FFFFFF', borderColor: confirmed ? colors.primary : colors.border }]}
            >
              <Text style={{ color: confirmed ? colors.primary : colors.textSub, fontWeight: '700', fontSize: 13 }}>{confirmed ? 'Đổi thiết bị' : 'Không đúng thiết bị'}</Text>
            </Pressable>
          </View>
          {confirmed && <Text accessibilityLiveRegion="polite" style={[s.nextStep, { color: colors.textSub }]}>Tiếp theo: chọn triệu chứng bên dưới để tìm dịch vụ.</Text>}
        </View>
      )}

      {(showPicker || !target) && (
        <View style={[s.pickerCard, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          {!target && !!result?.aiTargetOptions?.length && (
            <View nativeID="ai-target-options" style={{ gap: 6, marginBottom: 4 }}>
              <Text style={[s.sectionTitle, { color: colors.textDark }]}>AI chưa chắc chắn. Ảnh có thể là một trong các thiết bị sau:</Text>
              {result.aiTargetOptions.map((t) => (
                <Pressable key={t.id} nativeID={`ai-target-option-${t.id}`} disabled={busy} onPress={() => { setShowPicker(false); onSelectTarget(t.id); }} style={[s.optionCard, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}>
                  <Text style={[s.optionTitle, { color: colors.textDark }]}>{t.name}</Text>
                </Pressable>
              ))}
              <Text style={{ color: colors.textSub, fontSize: 12 }}>Không đúng? Tìm thiết bị khác bên dưới.</Text>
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
          {!available.length && <Text style={{ color: colors.textSub, fontSize: 12.5 }}>Không tìm thấy thiết bị phù hợp. Bạn có thể đổi danh mục bên dưới.</Text>}
          {available.map((t) => (
            <Pressable key={t.id} nativeID={`target-choice-${t.id}`} disabled={busy} onPress={() => { setShowPicker(false); onSelectTarget(t.id); }} style={[s.itemPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={{ color: colors.textDark, fontSize: 14, fontWeight: '600' }}>{t.name}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 8 },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 6 },
  eyebrow: { fontSize: 12, fontWeight: '700' },
  targetName: { fontSize: 16, fontWeight: '800' },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  nextStep: { fontSize: 12.5, lineHeight: 18, marginTop: 4 },
  confirmBtn: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  changeBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  pickerCard: { padding: 13, borderRadius: 16, borderWidth: 1, gap: 8 },
  sectionTitle: { fontSize: 13.5, fontWeight: '700' },
  optionCard: { padding: 12, borderRadius: 12, borderWidth: 1 },
  optionTitle: { fontSize: 14.5, fontWeight: '700' },
  input: { fontSize: 14, padding: 11, borderWidth: 1, borderRadius: 12 },
  itemPill: { paddingHorizontal: 12, paddingVertical: 11, borderRadius: 12, borderWidth: 1 },
});

// sizefile-exception: Existing animated result screen; scoped confirmation validation preserves current booking layout.
import React, { useRef } from 'react';
import { View, Text, ScrollView, Pressable, Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppTheme } from '../../../../theme';
import type { AiDiagnosisResponse } from '../../../../services/api/aiService';
import { hasConfirmedServiceSelection } from '../../../../services/api/confirmedServiceSelection';
import DiagnosisChoices from '../../../../components/diagnosis/DiagnosisChoices';

interface AiScanResultStepProps {
  result: AiDiagnosisResponse;
  imageUri: string | null;
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  onResultChange: React.Dispatch<React.SetStateAction<AiDiagnosisResponse | null>>;
  onConfirm: () => void;
  onRetake: () => void;
}

export function AiScanResultStep({
  result, imageUri, fadeAnim, slideAnim, onResultChange, onConfirm, onRetake,
}: AiScanResultStepProps) {
  const { colors, isDark } = useAppTheme();
  const scrollRef = useRef<ScrollView>(null);
  const revealCategories = useRef(false);
  const canConfirm = hasConfirmedServiceSelection(result);
  const objectTitle = result.target?.name || result.suggestedTargetName;
  const multipleInstances = (result.detections?.length || 0) > 1;
  const statusEyebrow = multipleInstances ? 'NHIỀU ĐỐI TƯỢNG TRONG ẢNH' : objectTitle
    ? (result.target ? 'ĐỐI TƯỢNG ĐÃ XÁC NHẬN' : 'ĐỐI TƯỢNG TRONG ẢNH')
    : result.recognitionStatus === 'AMBIGUOUS' ? 'CHƯA CHẮC CHẮN ĐỐI TƯỢNG' : 'CHỌN ĐỐI TƯỢNG THỦ CÔNG';
  const statusTitle = multipleInstances ? 'Chọn đối tượng cần dịch vụ' : objectTitle || (result.recognitionStatus === 'AMBIGUOUS'
    ? 'Chọn đối tượng phù hợp' : result.recognitionStatus === 'INVALID_IMAGE' ? 'Ảnh chưa hợp lệ' : 'Chưa nhận diện được đối tượng');
  const statusSub = multipleInstances ? 'Ảnh có nhiều vật thể. Chọn đối tượng bên dưới để xác nhận.' : objectTitle
    ? `Danh mục: ${result.categoryName} • ${result.target ? 'Chọn dịch vụ bên dưới' : 'Xác nhận đối tượng để xem dịch vụ'}`
    : result.recognitionStatus === 'AMBIGUOUS'
      ? 'AI tìm thấy các đối tượng gần giống — chọn bên dưới hoặc tìm thủ công'
      : (result.notes || 'Chụp lại rõ một đối tượng hoặc chọn danh mục thủ công');

  return (
    <>
      <ScrollView
        ref={scrollRef}
        onContentSizeChange={() => {
          if (!revealCategories.current) return;
          // Wait for the expanded category list to contribute to the scroll range.
          revealCategories.current = false;
          scrollRef.current?.scrollToEnd({ animated: true });
        }}
        nativeID="modal-ai-result-scroll" showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent}>
        <Animated.View nativeID="modal-ai-result-card" style={[s.cardWrap, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={[s.summaryCard, { backgroundColor: colors.surfaceMuted, borderColor: canConfirm ? colors.emerald : colors.border }]}>
            <View style={s.row}>
              <View style={[s.checkCircle, { backgroundColor: canConfirm ? colors.emeraldLight : colors.primaryLight }]}>
                <Ionicons name={canConfirm ? 'checkmark-circle' : 'sparkles'} size={18} color={canConfirm ? colors.emerald : colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.catEyebrow, { color: colors.primary }]}>{statusEyebrow}</Text>
                <Text style={[s.catTitle, { color: colors.textDark }]}>{statusTitle}</Text>
                <Text style={[s.subText, { color: colors.textSub }]}>{statusSub}</Text>
              </View>
            </View>

            {result.detectedLabels?.length ? (
              <View style={s.chipsRow}>
                {result.detectedLabels.map((lbl, idx) => (
                  <View key={idx} style={[s.labelChip, { backgroundColor: colors.primaryLight, borderColor: colors.border }]}>
                    <Text style={[s.labelChipText, { color: colors.primary }]}>#{lbl}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {result.suggestedServiceName ? (
              <View style={[s.serviceBox, { backgroundColor: isDark ? 'rgba(16,185,129,0.12)' : colors.emeraldLight, borderColor: colors.emerald }]}>
                <Text style={[s.serviceTag, { color: colors.emerald }]}>DỊCH VỤ ĐỀ XUẤT</Text>
                <Text style={[s.serviceName, { color: colors.textDark }]}>{result.suggestedServiceName}</Text>
                {result.estimatedPriceRange?.formatted ? (
                  <View style={s.inlinePriceRow}>
                    <Ionicons name="pricetag-outline" size={13} color={colors.amber} />
                    <Text style={[s.inlinePriceText, { color: colors.amber }]}>
                      Giá tham khảo: {result.estimatedPriceRange.formatted}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          {result.status === 'unavailable' && result.notes ? (
            <View style={[s.noteCard, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}>
              <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
              <Text style={[s.noteText, { color: colors.textDark }]}>{result.notes}</Text>
            </View>
          ) : null}

          <DiagnosisChoices
            result={result}
            imageUrl={imageUri}
            onResult={onResultChange}
            onRetake={onRetake}
            onCategoryPickerToggle={(expanded: boolean) => { revealCategories.current = expanded; }}
            onReset={() => onResultChange((p) => (p ? { ...p, status: 'needs_more_info', suggestedServiceId: null, suggestedServiceName: null, suggestedServices: [], estimatedPriceRange: null } : p))}
          />
        </Animated.View>
      </ScrollView>

      {canConfirm && (
        <View style={[s.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <Pressable nativeID="btn-confirm-booking" accessible accessibilityRole="button" accessibilityLabel="Xác nhận dịch vụ và tìm thợ" onPress={onConfirm} style={({ pressed }) => [s.confirmWrap, pressed && { opacity: 0.88 }]}>
            <LinearGradient colors={['#0EA5E9', '#0284C7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.confirmBtn}>
              <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
              <Text style={s.confirmText}>Xác nhận dịch vụ</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>
        </View>
      )}
    </>
  );
}

const s = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 10 },
  cardWrap: { gap: 12 },
  summaryCard: { borderRadius: 18, padding: 14, borderWidth: 1, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkCircle: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  catEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  catTitle: { fontSize: 16, fontWeight: '800', marginTop: 1 },
  subText: { fontSize: 11.5, marginTop: 1 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  labelChip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  labelChipText: { fontSize: 11, fontWeight: '600' },
  serviceBox: { marginTop: 2, borderWidth: 1, borderRadius: 14, padding: 12, gap: 4 },
  serviceTag: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
  serviceName: { fontSize: 15, fontWeight: '800' },
  inlinePriceRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  inlinePriceText: { fontSize: 12.5, fontWeight: '700' },
  noteCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 14, padding: 12, borderWidth: 1 },
  noteText: { fontSize: 12.5, flex: 1, lineHeight: 18 },
  footer: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, gap: 6, borderTopWidth: 1 },
  confirmWrap: { borderRadius: 14, overflow: 'hidden' },
  confirmBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 48, borderRadius: 14 },
  confirmText: { fontSize: 14.5, fontWeight: '700', color: '#FFFFFF' },
});

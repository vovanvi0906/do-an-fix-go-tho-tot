// sizefile-exception: Result presentation keeps the existing confirmation and category reveal flow together.
import React, { useRef } from 'react';
import { View, Text, ScrollView, Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppTheme } from '../../../../theme';
import type { AiDiagnosisResponse } from '../../../../services/api/aiService';
import { hasConfirmedServiceSelection } from '../../../../services/api/confirmedServiceSelection';
import DiagnosisChoices from '../../../../components/diagnosis/DiagnosisChoices';
import AiScanButton from '../AiScanButton';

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
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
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
        nativeID="modal-ai-result-scroll" style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.scrollContent, { paddingBottom: canConfirm ? 16 : Math.max(insets.bottom, 20) }]}>
        <Animated.View nativeID="modal-ai-result-card" style={[s.cardWrap, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <LinearGradient colors={canConfirm ? ['#092C34', '#0E3443', '#10223A'] : ['#101F39', '#10364C', '#10223A']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={[s.summaryCard, { borderColor: canConfirm ? '#34D39988' : '#38BDF855' }]}>
            <View style={s.heroTop}>
              <Text style={s.heroLabel}>04 / KẾT QUẢ AI VISION</Text>
              <View style={s.heroPill}><View style={[s.heroDot, { backgroundColor: canConfirm ? '#6EE7B7' : '#67E8F9' }]} />
                <Text style={s.heroPillText}>{canConfirm ? 'Sẵn sàng đặt lịch' : 'Cần bạn xác nhận'}</Text></View>
            </View>
            <View style={s.row}>
              <View style={[s.checkCircle, { backgroundColor: canConfirm ? 'rgba(52,211,153,0.14)' : 'rgba(56,189,248,0.14)' }]}>
                <Ionicons name={canConfirm ? 'checkmark-circle-outline' : result.recognitionStatus === 'INVALID_IMAGE' ? 'image-outline' : 'sparkles-outline'} size={26} color={canConfirm ? '#6EE7B7' : '#67E8F9'} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.catEyebrow, { color: '#8CD6EE' }]}>{statusEyebrow}</Text>
                <Text accessibilityRole="header" style={[s.catTitle, { color: '#F0F9FF' }]}>{statusTitle}</Text>
                <Text style={[s.subText, { color: '#B4CCDD' }]}>{statusSub}</Text>
              </View>
            </View>

            {result.detectedLabels?.length ? (
              <View style={s.chipsRow}>
                {result.detectedLabels.map((lbl, idx) => (
                  <View key={idx} style={[s.labelChip, { backgroundColor: 'rgba(56,189,248,0.1)', borderColor: '#28546A' }]}>
                    <Text style={[s.labelChipText, { color: '#BAE6FD' }]}>#{lbl}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {result.suggestedServiceName ? (
              <View style={[s.serviceBox, { backgroundColor: 'rgba(4,21,37,0.4)', borderColor: '#28616B' }]}>
                <Text style={[s.serviceTag, { color: '#6EE7B7' }]}>{canConfirm ? 'DỊCH VỤ BẠN ĐÃ CHỌN' : 'DỊCH VỤ ĐỀ XUẤT'}</Text>
                <Text style={[s.serviceName, { color: '#F0F9FF' }]}>{result.suggestedServiceName}</Text>
                {result.estimatedPriceRange?.formatted ? (
                  <View style={s.inlinePriceRow}>
                    <Ionicons name="pricetag-outline" size={15} color="#FDE68A" />
                    <Text style={[s.inlinePriceText, { color: '#FDE68A' }]}>
                      Giá tham khảo: {result.estimatedPriceRange.formatted}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </LinearGradient>

          <View style={[s.nextSteps, { backgroundColor: colors.brandTint, borderColor: colors.border }]}>
            {[{ label: 'Xác nhận thiết bị', done: !!result.target?.id }, { label: 'Chọn dịch vụ', done: canConfirm }].map((step, index) => (
              <View key={step.label} style={s.nextStepItem}>
                <View style={[s.stepNumber, { backgroundColor: step.done ? colors.successBg : colors.surface, borderColor: step.done ? colors.success : colors.border }]}>
                  {step.done ? <Ionicons name="checkmark" size={13} color={colors.success} /> : <Text style={{ color: colors.brand, fontSize: 11, fontWeight: '700' }}>{index + 1}</Text>}
                </View>
                <Text style={[s.nextStepText, { color: step.done ? colors.success : colors.textSecondary }]}>{step.label}</Text>
              </View>
            ))}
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
        <View style={[s.footer, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 16) }]}>
          <AiScanButton active label="Xác nhận dịch vụ" iconName="shield-checkmark-outline" nativeID="btn-confirm-booking"
            accessibilityLabel="Xác nhận dịch vụ và tìm thợ" onPress={onConfirm} />
        </View>
      )}
    </>
  );
}

const s = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 10 },
  cardWrap: { gap: 12 },
  summaryCard: { borderRadius: 20, padding: 18, borderWidth: 1, gap: 16, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  heroLabel: { color: '#7CB7D1', fontSize: 9, letterSpacing: 1.3, fontWeight: '700' },
  heroPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(125,211,252,0.09)', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4 },
  heroDot: { width: 4, height: 4, borderRadius: 2 },
  heroPillText: { fontSize: 9, color: '#CFFAFE', fontWeight: '600' },
  nextSteps: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 14, borderRadius: 14, borderWidth: 1 },
  nextStepItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  stepNumber: { width: 23, height: 23, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  nextStepText: { fontSize: 11, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkCircle: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  catEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  catTitle: { fontSize: 22, lineHeight: 29, fontWeight: '700', marginTop: 4, letterSpacing: -0.4 },
  subText: { fontSize: 12, lineHeight: 19, marginTop: 5 },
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
});

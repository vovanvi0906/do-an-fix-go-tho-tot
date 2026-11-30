import { Ionicons } from '@expo/vector-icons';
import VisualAnalysisSummary from './VisualAnalysisSummary';
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { diagnoseIssueImage } from '../../services/api/aiService';
import { catalogService } from '../../services/api/catalogService';
import TargetCandidateSection from './TargetCandidateSection';
import SymptomQuestionSection from './SymptomQuestionSection';
import ServiceRecommendationSection from './ServiceRecommendationSection';
import { useAppTheme } from '../../theme';

export default function DiagnosisChoices({ result, imageUrl, description = '', onResult, onReset, onRetake, onCategoryPickerToggle }) {
  const { colors } = useAppTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState(description);
  const [categories, setCategories] = useState([]);
  const [changingCategory, setChangingCategory] = useState(false);
  const [lastAnswers, setLastAnswers] = useState({});
  const generation = useRef(0);
  const locked = useRef(false);
  const targetId = result?.target?.id || null;

  useEffect(() => {
    generation.current += 1; locked.current = false; setBusy(false); setError('');
    return () => { generation.current += 1; locked.current = false; };
  }, [imageUrl]);

  useEffect(() => {
    if (result?.availableCategories?.length) return;
    let active = true;
    catalogService.getCategories().then((rows) => { if (active) setCategories(rows); })
      .catch(() => { if (active) setError('Không tải được danh mục. Kiểm tra kết nối và thử lại.'); });
    return () => { active = false; };
  }, [result?.availableCategories]);

  const answer = async (answers) => {
    if (locked.current) return;
    locked.current = true;
    const version = ++generation.current;
    setBusy(true);
    setError('');
    setLastAnswers(answers);
    onReset?.();
    try {
      const res = await diagnoseIssueImage(result?.imageUrl || imageUrl, note, answers);
      if (version === generation.current) onResult(res);
    } catch (err) {
      if (version === generation.current) setError(err.message || 'Không thể kết nối. Vui lòng thử lại hoặc chọn thủ công.');
    } finally {
      if (version === generation.current) { locked.current = false; setBusy(false); }
    }
  };

  const selectCategory = (categoryId) => { setChangingCategory(false); answer({ categoryId }); };
  const categoryRows = result?.availableCategories?.length ? result.availableCategories : categories;
  const visualSuggestions = (!result?.visualAnalysisStatus || result.visualAnalysisStatus === 'suggestions' ? result?.visualServiceSuggestions || [] : []).filter((item) => !targetId || item.targetId === targetId);
  const context = { categoryId: result?.suggestedCategoryId, ...(targetId ? { targetId } : {}) };

  const activeImageUrl = result?.imageUrl || imageUrl;

  return (
    <View nativeID="diagnosis-choices-container" style={s.container}>
      <VisualAnalysisSummary key={activeImageUrl} result={result} imageUri={activeImageUrl} />

      {!!result?.suggestedCategoryId && (
        <TargetCandidateSection key={`${imageUrl || result?.imageUrl}:${result?.suggestedCategoryId}`} result={result} onSelectTarget={(id) => answer({ categoryId: result?.suggestedCategoryId, targetId: id })} onSelectCategory={selectCategory} busy={busy} />
      )}

      <View style={[s.sectionCard, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
        <Text style={[s.flowTitle, { color: colors.textDark }]}>1. Xác nhận thiết bị → 2. Triệu chứng → 3. Dịch vụ</Text>
        <TextInput nativeID="diagnosis-description-input" value={note} onChangeText={setNote} placeholder="Mô tả thiết bị và triệu chứng" placeholderTextColor={colors.textMuted} multiline editable={!busy} style={[s.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.textDark }]} />
        <Pressable nativeID="diagnosis-choice-retry" disabled={busy} onPress={() => answer({})} style={[s.retryPill, { backgroundColor: colors.primaryLight, borderColor: colors.border }]}>
          <Text style={[s.retryText, { color: colors.primary }]}>Phân tích lại ảnh và mô tả</Text>
        </Pressable>
      </View>

      {busy && <ActivityIndicator nativeID="diagnosis-choices-loading" color={colors.primary} style={{ marginVertical: 6 }} />}
      {!!error && (
        <View style={[s.errorBox, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>
          <Pressable disabled={busy} onPress={() => answer(lastAnswers)} style={s.retryInline}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Thử lại</Text>
          </Pressable>
        </View>
      )}

      {!!visualSuggestions.length && (
        <View nativeID="visual-service-suggestions" style={[s.sectionCard, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          <Text style={[s.boxTitle, { color: colors.textDark }]}>Dịch vụ gợi ý từ dấu hiệu trong ảnh</Text>
          <Text style={[s.boxSub, { color: colors.textSub }]}>Đây là gợi ý ban đầu. Thợ cần kiểm tra trước khi kết luận nguyên nhân và cách xử lý.</Text>
          {visualSuggestions.map((item) => (
            <View key={`${item.targetId}:${item.id}`} style={[s.suggestRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[s.suggestName, { color: colors.textDark }]}>{item.name}</Text>
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>{item.targetName}</Text>
              <Text style={{ color: colors.textSub, fontSize: 12 }}>{item.reason}</Text>
              <Pressable accessibilityRole="button" nativeID={`visual-service-${item.id}`} disabled={busy} onPress={() => answer({ categoryId: item.categoryId, targetId: item.targetId, serviceId: item.id })} style={[s.pickBtn, { backgroundColor: colors.primary }]}>
                <Text style={s.pickBtnText}>Chọn dịch vụ này</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {targetId && (
        <View style={[s.sectionCard, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          <Text style={[s.boxTitle, { color: colors.emerald }]}>Dịch vụ đề xuất</Text>
          <SymptomQuestionSection key={`${result?.suggestedCategoryId}:${targetId}`} questions={result?.questions} onAnswerQuestion={(id, value) => answer({ ...context, [id]: value })} busy={busy} />
          <ServiceRecommendationSection key={targetId} targetId={targetId} targetName={result?.target?.name} categoryId={result?.suggestedCategoryId} suggestedServices={result?.suggestedServices} onSelectService={(id, options) => answer({ ...context, ...(!options?.manual && result?.selectedSymptomIds?.length ? { symptomIds: result.selectedSymptomIds } : {}), serviceId: id })} busy={busy} />
        </View>
      )}

      <View style={s.utilityRow}>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => { const expanded = !changingCategory; onCategoryPickerToggle?.(expanded); setChangingCategory(expanded); }} style={({ pressed }) => [s.utilityBtn, { borderColor: colors.border, backgroundColor: pressed ? colors.primaryLight : colors.surface }]}>
          <Ionicons name="grid-outline" size={17} color={colors.primary} />
          <Text style={{ color: colors.textDark, fontWeight: '600', fontSize: 12 }}>Đổi / chọn danh mục</Text>
        </Pressable>
        {onRetake && <Pressable accessibilityRole="button" accessibilityLabel="Chụp lại ảnh khác" disabled={busy} onPress={onRetake} style={({ pressed }) => [s.utilityBtn, { borderColor: colors.border, backgroundColor: pressed ? colors.primaryLight : colors.surface }]}>
          <Ionicons name="camera-outline" size={17} color={colors.primary} />
          <Text style={{ color: colors.textDark, fontWeight: '600', fontSize: 12 }}>Chụp lại ảnh</Text>
        </Pressable>}
      </View>
      {(changingCategory || !result?.suggestedCategoryId) && (
        <View style={s.catList}>
          {categoryRows.map((category) => (
            <Pressable key={category.id} nativeID={`diagnosis-choice-${category.id}`} disabled={busy} onPress={() => selectCategory(category.id)} style={[s.catChip, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
              <Text style={{ color: colors.textDark, fontWeight: '600', fontSize: 13 }}>{category.name}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { gap: 10 },
  sectionCard: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 8 },
  flowTitle: { fontSize: 12.5, fontWeight: '700' },
  input: { padding: 11, borderWidth: 1, borderRadius: 12, fontSize: 13, minHeight: 54, textAlignVertical: 'top' },
  retryPill: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  retryText: { fontSize: 12.5, fontWeight: '700' },
  errorBox: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 6 },
  errorText: { color: '#EF4444', fontSize: 12.5, fontWeight: '600' },
  retryInline: { paddingVertical: 4 },
  boxTitle: { fontSize: 14, fontWeight: '700' },
  boxSub: { fontSize: 12, lineHeight: 17 },
  suggestRow: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 4 },
  suggestName: { fontSize: 14, fontWeight: '700' },
  pickBtn: { marginTop: 6, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  pickBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  utilityRow: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  utilityBtn: { flex: 1, minHeight: 46, flexDirection: 'row', gap: 7, borderRadius: 12, borderWidth: 1, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  catList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, borderWidth: 1 },
});

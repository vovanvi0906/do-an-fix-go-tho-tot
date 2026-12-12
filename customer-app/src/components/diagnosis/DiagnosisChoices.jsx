import { componentSize, radius, spacing, typography } from '../../theme/tokens';
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { diagnoseIssueImage } from '../../services/api/aiService';
import { catalogService } from '../../services/api/catalogService';
import TargetCandidateSection from './TargetCandidateSection';
import DetectionPreview from './DetectionPreview';
import ServiceRecommendationSection from './ServiceRecommendationSection';
import { useAppTheme } from '../../theme';

export default function DiagnosisChoices({ result, imageUrl, description = '', onResult, onReset, onRetake, onCategoryPickerToggle }) {
  const { colors } = useAppTheme();
  const [busy,setBusy]=useState(false), [error,setError]=useState(''), [note,setNote]=useState(description || result?.issueDescription || '');
  const [categories,setCategories]=useState([]), [changingCategory,setChangingCategory]=useState(false);
  const generation=useRef(0), locked=useRef(false), last=useRef({});
  const targetId=result?.target?.id;
  useEffect(()=>{generation.current+=1;locked.current=false;setBusy(false);setError('');return()=>{generation.current+=1;};},[imageUrl]);
  useEffect(()=>{let active=true;if(!result?.availableCategories?.length) catalogService.getCategories().then(v=>{if(active)setCategories(v);}).catch(()=>{if(active)setError('Không tải được danh mục. Vui lòng thử lại.');});return()=>{active=false;};},[result?.availableCategories]);
  const answer=async(answers)=>{
    if(locked.current)return;
    locked.current=true;const version=++generation.current;last.current=answers;setBusy(true);setError('');onReset?.();
    try{const data=await diagnoseIssueImage(result?.imageUrl || imageUrl,note,answers);if(version===generation.current)onResult(data);}
    catch(err){if(version===generation.current)setError(err.message || 'Không thể kết nối. Vui lòng thử lại.');}
    finally{if(version===generation.current){locked.current=false;setBusy(false);}}
  };
  const rows=result?.availableCategories?.length?result.availableCategories:categories;
  return <View nativeID="diagnosis-choices-container" style={s.container}>
    {!!(result?.imageUrl || imageUrl) && <DetectionPreview key={result?.imageUrl || imageUrl} imageUrl={result?.imageUrl || imageUrl} detections={result?.detections || []} experimentalPreview={!!result?.experimentalPreview || result?.detectorSupportStatus === 'EXPERIMENTAL_PREVIEW'} busy={busy} onSelectTarget={id=>answer({targetId:id})} />}
    <Text accessibilityRole="header" style={[s.flowTitle,{color:colors.textDark}]}>Thiết bị & dịch vụ phù hợp</Text>
    <TargetCandidateSection result={result} busy={busy} onSelectTarget={id=>answer({targetId:id})} />
    {busy && <ActivityIndicator nativeID="diagnosis-choices-loading" color={colors.primary} />}
    {!!error && <View><Text accessibilityRole="alert" style={[s.errorText, { color: colors.danger }]}>{error}</Text><Pressable disabled={busy} onPress={()=>answer(last.current)}><Text style={{color:colors.primary}}>Thử lại</Text></Pressable></View>}
    {!!targetId && <ServiceRecommendationSection targetId={targetId} targetName={result.target.name} categoryId={result.suggestedCategoryId}
      suggestedServices={result.services || result.availableServices || []} busy={busy}
      onSelectService={id=>answer({targetId,categoryId:result.suggestedCategoryId,serviceId:id})} />}
    <View style={[s.sectionCard,{backgroundColor:colors.surfaceMuted,borderColor:colors.border}]}>
      <Text style={[s.boxTitle, {color:colors.textDark}]}>Ghi chú cho thợ</Text>
      <Text style={[s.boxSub, {color:colors.textMuted}]}>Thông tin thêm để thợ chuẩn bị, không dùng để kết luận bằng AI.</Text>
      <TextInput nativeID="diagnosis-description-input" accessibilityLabel="Ghi chú cho thợ" value={note} onChangeText={setNote}
        placeholder="Bạn muốn thợ hỗ trợ việc gì?" placeholderTextColor={colors.textMuted} multiline editable={!busy}
        style={[s.input,{color:colors.textDark,borderColor:colors.border}]} />
      <Pressable nativeID="diagnosis-choice-retry" accessibilityRole="button" style={s.retryInline} disabled={busy} onPress={()=>answer(targetId?{targetId}: {})}>
        <Text style={{color:colors.primary}}>{targetId?'Cập nhật ghi chú':'Nhận diện lại ảnh'}</Text>
      </Pressable>
    </View>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: changingCategory, disabled: busy }} style={[s.utilityBtn, {borderColor:colors.border,backgroundColor:colors.surfaceMuted}]} disabled={busy} onPress={()=>{const next=!changingCategory;setChangingCategory(next);onCategoryPickerToggle?.(next);}}>
      <Text style={{color:colors.primary}}>Đổi / chọn danh mục</Text>
    </Pressable>
    {(changingCategory || !result?.availableTargets?.length) && <View style={s.catList}>{rows.map(c=><Pressable key={c.id} nativeID={`diagnosis-choice-${c.id}`} accessibilityRole="button" style={[s.catChip,{backgroundColor:colors.surface,borderColor:colors.border}]} disabled={busy} onPress={()=>{setChangingCategory(false);answer({categoryId:c.id});}}><Text style={{color:colors.textDark}}>{c.name}</Text></Pressable>)}</View>}
    {onRetake && <Pressable accessibilityRole="button" accessibilityLabel="Chụp lại ảnh khác" style={s.utilityBtn} disabled={busy} onPress={onRetake}><Text style={{color:colors.primary}}>Chụp lại ảnh rõ một đối tượng</Text></Pressable>}
  </View>;
}

const s = StyleSheet.create({
  container: { gap: spacing.md },
  sectionCard: { borderRadius: 18, borderWidth: 1, padding: spacing.lg, gap: spacing.sm },
  flowTitle: { fontSize: typography.section.fontSize, lineHeight: typography.section.lineHeight, fontWeight: '700', marginTop: spacing.sm, letterSpacing: -0.3 },
  input: { padding: spacing.md, borderWidth: 1, borderRadius: radius.control, fontSize: typography.caption.fontSize, minHeight: componentSize.input, textAlignVertical: 'top' },
  retryPill: { alignSelf: 'flex-start', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.control, borderWidth: 1 },
  retryText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  errorBox: { borderRadius: radius.control, borderWidth: 1, padding: spacing.md, gap: spacing.xs },
  errorText: { fontSize: typography.caption.fontSize, fontWeight: '600' },
  retryInline: { paddingVertical: spacing.xs },
  boxTitle: { fontSize: typography.label.fontSize, fontWeight: '700' },
  boxSub: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  suggestRow: { borderRadius: radius.control, borderWidth: 1, padding: spacing.md, gap: spacing.xs },
  suggestName: { fontSize: typography.caption.fontSize, fontWeight: '700' },
  pickBtn: { marginTop: spacing.xs, paddingVertical: spacing.sm, borderRadius: radius.control, alignItems: 'center' },
  pickBtnText: { color: '#FFFFFF', fontSize: typography.caption.fontSize, fontWeight: '700' },
  utilityRow: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs },
  utilityBtn: { flex: 1, minHeight: componentSize.touch, flexDirection: 'row', gap: spacing.sm, borderRadius: radius.control, borderWidth: 1, paddingHorizontal: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  catList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  catChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.control, borderWidth: 1 },
});

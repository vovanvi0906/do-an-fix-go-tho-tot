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
    <Text style={[s.flowTitle,{color:colors.textDark}]}>1. Xác nhận đối tượng → 2. Chọn dịch vụ</Text>
    <TargetCandidateSection result={result} busy={busy} onSelectTarget={id=>answer({targetId:id})} />
    {busy && <ActivityIndicator nativeID="diagnosis-choices-loading" color={colors.primary} />}
    {!!error && <View><Text accessibilityRole="alert" style={s.errorText}>{error}</Text><Pressable disabled={busy} onPress={()=>answer(last.current)}><Text style={{color:colors.primary}}>Thử lại</Text></Pressable></View>}
    {!!targetId && <ServiceRecommendationSection targetId={targetId} targetName={result.target.name} categoryId={result.suggestedCategoryId}
      suggestedServices={result.services || result.availableServices || []} busy={busy}
      onSelectService={id=>answer({targetId,categoryId:result.suggestedCategoryId,serviceId:id})} />}
    <View style={[s.sectionCard,{backgroundColor:colors.surfaceMuted,borderColor:colors.border}]}>
      <Text style={{color:colors.textDark}}>Ghi chú cho thợ (không dùng để kết luận bằng AI)</Text>
      <TextInput nativeID="diagnosis-description-input" accessibilityLabel="Ghi chú cho thợ" value={note} onChangeText={setNote}
        placeholder="Bạn muốn thợ hỗ trợ việc gì?" placeholderTextColor={colors.textMuted} multiline editable={!busy}
        style={[s.input,{color:colors.textDark,borderColor:colors.border}]} />
      <Pressable nativeID="diagnosis-choice-retry" disabled={busy} onPress={()=>answer(targetId?{targetId}: {})}>
        <Text style={{color:colors.primary}}>{targetId?'Cập nhật ghi chú':'Nhận diện lại ảnh'}</Text>
      </Pressable>
    </View>
    <Pressable disabled={busy} onPress={()=>{const next=!changingCategory;setChangingCategory(next);onCategoryPickerToggle?.(next);}}>
      <Text style={{color:colors.primary}}>Đổi / chọn danh mục</Text>
    </Pressable>
    {(changingCategory || !result?.availableTargets?.length) && rows.map(c=><Pressable key={c.id} nativeID={`diagnosis-choice-${c.id}`} disabled={busy} onPress={()=>{setChangingCategory(false);answer({categoryId:c.id});}}><Text style={{color:colors.textDark,paddingVertical:10}}>{c.name}</Text></Pressable>)}
    {onRetake && <Pressable accessibilityRole="button" accessibilityLabel="Chụp lại ảnh khác" disabled={busy} onPress={onRetake}><Text style={{color:colors.primary}}>Chụp lại ảnh rõ một đối tượng</Text></Pressable>}
  </View>;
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

import { radius, spacing, typography } from '../../theme/tokens';
import React, { useState } from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import { useAppTheme } from '../../theme';

/** Normalized boxes refer to the uploaded, focused image shown here. */
export default function DetectionPreview({ imageUrl, detections = [], onSelectTarget, busy, experimentalPreview = false }) {
  const { colors } = useAppTheme();
  const [ratio, setRatio] = useState(null);
  return <View style={{ gap: spacing.sm }}>
    {experimentalPreview && !!detections.length && (
      <Text style={{ color: colors.textSub, fontSize: typography.caption.fontSize }}>Thử nghiệm nội bộ (RESEARCH_ONLY, 10 thiết bị) — Vui lòng xác nhận hoặc chọn thủ công nếu chưa đúng.</Text>
    )}
    <View style={{ width: '100%', ...(detections.length && ratio ? { aspectRatio: ratio } : { height: 180 }) }}>
      <Image accessibilityLabel="Ảnh đối tượng đã chọn" source={{ uri: imageUrl }}
        onLoad={event => { const { width, height } = event.nativeEvent.source || {}; if (width && height) setRatio(width / height); }}
        style={{ width: '100%', height: '100%', borderRadius: radius.control }} resizeMode="contain" />
      {!!ratio && detections.map((d, index) => <View key={d.id} pointerEvents="none" testID={`detector-box-${index}`}
        style={{ position: 'absolute', left: `${d.xyxy[0] * 100}%`, top: `${d.xyxy[1] * 100}%`,
          width: `${(d.xyxy[2] - d.xyxy[0]) * 100}%`, height: `${(d.xyxy[3] - d.xyxy[1]) * 100}%`,
          borderWidth: 2, borderColor: colors.primary }}>
        <Text style={{ color: '#FFFFFF', backgroundColor: colors.primary, alignSelf: 'flex-start' }}>{index + 1}</Text>
      </View>)}
    </View>
    {detections.length > 1 && <Text style={{ color: colors.textDark }}>Ảnh có nhiều đối tượng. Chọn đối tượng cần dịch vụ:</Text>}
    {detections.map((d, index) => <View key={d.id} style={{ gap: spacing.xs }}>
      <Text style={{ color: colors.textSub }}>Đối tượng {index + 1}{d.targets.length > 1 ? ' — cần xác nhận nhóm dịch vụ' : ''}</Text>
      {d.targets.map(t => <Pressable key={t.targetId} accessibilityRole="button" disabled={busy}
        onPress={() => onSelectTarget(t.targetId)} style={{ padding: spacing.sm, borderWidth: 1, borderColor: colors.primary, borderRadius: radius.compact }}>
        <Text style={{ color: colors.textDark }}>{t.targetName}</Text>
      </Pressable>)}
    </View>)}
  </View>;
}

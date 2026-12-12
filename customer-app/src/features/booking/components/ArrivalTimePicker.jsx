import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React, { useRef, useState } from 'react';
import { View, Text, Pressable, Modal, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { formatArrivalWindow } from '../utils/arrivalWindow';

const ROW_HEIGHT = 48;
const HOURS = Array.from({ length: 24 }, (_, index) => index);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);

function TimeWheel({ values, value, onChange, label, colors }) {
  const listRef = useRef(null);
  const select = (next) => {
    const index = Math.max(0, Math.min(values.length - 1, next));
    onChange(index);
    listRef.current?.scrollToOffset({ offset: index * ROW_HEIGHT, animated: true });
  };
  return <View style={s.wheelColumn}>
    <Text style={[s.wheelLabel, { color: colors.textSub }]}>{label}</Text>
    <View style={s.wheelFrame}>
      <View pointerEvents="none" style={[s.selection, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]} />
      <FlatList
        ref={listRef}
        accessibilityRole="adjustable"
        accessibilityValue={{ min: 0, max: values.length - 1, now: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) => select(value + (nativeEvent.actionName === 'increment' ? 1 : -1))}
        testID={`arrival-wheel-${label === 'Giờ' ? 'hour' : 'minute'}`}
        accessibilityLabel={`Cuộn chọn ${label.toLowerCase()}`}
        data={values}
        initialScrollIndex={value}
        getItemLayout={(_, index) => ({ length: ROW_HEIGHT, offset: index * ROW_HEIGHT, index })}
        keyExtractor={item => String(item)}
        contentContainerStyle={s.wheelContent}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW_HEIGHT}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={event => onChange(Math.max(0, Math.min(values.length - 1, Math.round(event.nativeEvent.contentOffset.y / ROW_HEIGHT))))}
        renderItem={({ item }) => <Pressable accessibilityLabel={`${String(item).padStart(2, '0')} ${label.toLowerCase()}`} onPress={() => select(item)} style={s.wheelItem}>
          <Text style={[s.wheelNumber, { color: item === value ? colors.primary : colors.textMuted, fontWeight: item === value ? '800' : '500' }]}>{String(item).padStart(2, '0')}</Text>
        </Pressable>}
      />
    </View>
  </View>;
}

function ArrivalTimeDialog({ visible, value, onConfirm, onClose }) {
  const { colors } = useAppTheme();
  const [hour, setHour] = useState(Math.floor(value / 60));
  const [minute, setMinute] = useState(value % 60);
  const start = hour * 60 + minute;
  return <Modal transparent visible animationType="fade" onRequestClose={onClose}>
    <View style={[s.overlay, { backgroundColor: colors.overlay }]}>
      <Pressable accessibilityLabel="Đóng chọn giờ" onPress={onClose} style={StyleSheet.absoluteFillObject} />
      <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={s.header}>
          <Text accessibilityRole="header" style={[s.title, { color: colors.textDark }]}>Chọn giờ thợ đến</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Hủy chọn giờ" onPress={onClose} style={[s.close, { backgroundColor: colors.surfaceMuted }]}><Ionicons name="close" size={22} color={colors.textSub} /></Pressable>
        </View>
        <Text style={[s.hint, { color: colors.textSub }]}>Cuộn để chọn giờ bắt đầu. Khung giờ thợ đến được tính thêm 2 tiếng.</Text>
        <View style={s.wheels}>
          <TimeWheel values={HOURS} value={hour} onChange={setHour} label="Giờ" colors={colors} />
          <Text style={[s.colon, { color: colors.primary }]}>:</Text>
          <TimeWheel values={MINUTES} value={minute} onChange={setMinute} label="Phút" colors={colors} />
        </View>
        <View style={[s.preview, { backgroundColor: colors.primaryLight }]}>
          <Text style={[s.previewLabel, { color: colors.textSub }]}>Khung giờ thợ đến (+2 tiếng)</Text>
          <Text accessibilityLiveRegion="polite" style={[s.previewValue, { color: colors.primary }]}>{formatArrivalWindow(start)}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => onConfirm(start)} style={({ pressed }) => [s.confirm, { backgroundColor: colors.primaryDeep, opacity: pressed ? 0.8 : 1 }]}><Text style={[s.confirmText, { color: colors.onBrand }]}>Xác nhận giờ đến</Text></Pressable>
      </View>
    </View>
  </Modal>;
}

export default function ArrivalTimePicker(props) {
  return props.visible ? <ArrivalTimeDialog {...props} /> : null;
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  card: { borderWidth: 1, borderRadius: radius.card, padding: spacing.xl, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, fontSize: typography.section.fontSize, fontWeight: '700' },
  close: { width: componentSize.touch, height: componentSize.touch, borderRadius: radius.card, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  wheels: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  wheelColumn: { flex: 1, gap: spacing.sm },
  wheelLabel: { fontSize: typography.caption.fontSize, textAlign: 'center', fontWeight: '600' },
  wheelFrame: { height: ROW_HEIGHT * 5, overflow: 'hidden' },
  wheelContent: { paddingVertical: ROW_HEIGHT * 2 },
  selection: { position: 'absolute', top: ROW_HEIGHT * 2, left: 0, right: 0, height: ROW_HEIGHT, borderWidth: 1, borderRadius: radius.control },
  wheelItem: { height: ROW_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  wheelNumber: { fontSize: typography.display.fontSize, fontVariant: ['tabular-nums'] },
  colon: { fontSize: typography.display.fontSize, fontWeight: '700', paddingTop: spacing.xl },
  preview: { padding: spacing.md, borderRadius: radius.control, gap: spacing.xs },
  previewLabel: { fontSize: typography.caption.fontSize },
  previewValue: { fontSize: typography.body.fontSize, fontWeight: '700' },
  confirm: { minHeight: componentSize.button, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  confirmText: { fontSize: typography.caption.fontSize, fontWeight: '700' },
});

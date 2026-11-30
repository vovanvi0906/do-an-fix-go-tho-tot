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
        <Pressable accessibilityRole="button" onPress={() => onConfirm(start)} style={({ pressed }) => [s.confirm, { backgroundColor: colors.primaryDeep, opacity: pressed ? 0.8 : 1 }]}><Text style={s.confirmText}>Xác nhận giờ đến</Text></Pressable>
      </View>
    </View>
  </Modal>;
}

export default function ArrivalTimePicker(props) {
  return props.visible ? <ArrivalTimeDialog {...props} /> : null;
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 20 },
  card: { borderWidth: 1, borderRadius: 24, padding: 20, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, fontSize: 18, fontWeight: '800' },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 13, lineHeight: 19 },
  wheels: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  wheelColumn: { flex: 1, gap: 8 },
  wheelLabel: { fontSize: 12, textAlign: 'center', fontWeight: '600' },
  wheelFrame: { height: ROW_HEIGHT * 5, overflow: 'hidden' },
  wheelContent: { paddingVertical: ROW_HEIGHT * 2 },
  selection: { position: 'absolute', top: ROW_HEIGHT * 2, left: 0, right: 0, height: ROW_HEIGHT, borderWidth: 1, borderRadius: 12 },
  wheelItem: { height: ROW_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  wheelNumber: { fontSize: 26, fontVariant: ['tabular-nums'] },
  colon: { fontSize: 28, fontWeight: '700', paddingTop: 20 },
  preview: { padding: 14, borderRadius: 14, gap: 5 },
  previewLabel: { fontSize: 12 },
  previewValue: { fontSize: 17, fontWeight: '800' },
  confirm: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  confirmText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});

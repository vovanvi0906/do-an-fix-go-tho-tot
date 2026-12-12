import { radius, spacing, typography } from '../../theme/tokens';
import React, { useState } from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useWorkerUI } from './WorkerUI';

export function JobDatePicker({ selected, onSelect }) {
  const { C } = useWorkerUI();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(new Date());
  const year = month.getFullYear(), monthIndex = month.getMonth();
  const offset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const count = new Date(year, monthIndex + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => {
    const day = index - offset + 1;
    return day > 0 && day <= count ? day : null;
  });
  const today = new Date();
  const choose = date => { onSelect(date); setOpen(false); };
  return <>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Chọn ngày công việc"
      onPress={() => { setMonth(selected || new Date()); setOpen(true); }}
      style={{ padding: spacing.md, borderRadius: radius.control, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper }}>
      <Text style={{ color: C.ink }}>📅 {selected ? selected.toLocaleDateString('vi-VN') : 'Chọn ngày trên lịch'}</Text>
    </TouchableOpacity>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, justifyContent: 'center', padding: spacing.xl, backgroundColor: 'rgba(0,0,0,0.6)' }}>
        <View accessibilityViewIsModal style={{ backgroundColor: C.paper, borderRadius: radius.card, padding: spacing.lg, gap: spacing.lg, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <Text style={{ color: C.ink, fontSize: typography.section.fontSize, fontWeight: '700' }}>Chọn ngày công việc</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Tháng trước" onPress={() => setMonth(new Date(year, monthIndex - 1, 1))} style={{ padding: spacing.sm }}><ChevronLeft color={C.green} size={22} /></TouchableOpacity>
            <Text style={{ color: C.ink, fontWeight: '700' }}>Tháng {monthIndex + 1}/{year}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Tháng sau" onPress={() => setMonth(new Date(year, monthIndex + 1, 1))} style={{ padding: spacing.sm }}><ChevronRight color={C.green} size={22} /></TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row' }}>
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(label => <Text key={label} style={{ width: '14.285714%', textAlign: 'center', color: C.muted }}>{label}</Text>)}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {cells.map((day, index) => {
              const date = day ? new Date(year, monthIndex, day) : null;
              const active = date && selected?.toDateString() === date.toDateString();
              return <View key={index} style={{ width: '14.285714%', height: 44 }}>
                {date && <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Chọn ngày ${day}/${monthIndex + 1}/${year}`} accessibilityState={{ selected: Boolean(active) }}
                  onPress={() => choose(date)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control, backgroundColor: active ? C.navy : C.paper }}>
                  <Text style={{ color: active ? C.onHero : C.ink, fontWeight: '600' }}>{day}</Text>
                </TouchableOpacity>}
              </View>;
            })}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <TouchableOpacity accessibilityRole="button" onPress={() => choose(new Date(today.getFullYear(), today.getMonth(), today.getDate()))} style={{ padding: spacing.md }}><Text style={{ color: C.green }}>Hôm nay</Text></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" onPress={() => setOpen(false)} style={{ padding: spacing.md }}><Text style={{ color: C.ink }}>Đóng</Text></TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  </>;
}

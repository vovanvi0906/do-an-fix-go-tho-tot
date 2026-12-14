import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { componentSize, radius, spacing, typography } from '../../../theme/tokens';

export default function AvatarSourceSheet({ visible, onClose, onCamera, onLibrary }) {
  const { colors: C } = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[s.overlay, { backgroundColor: C.scrim }]}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Đóng chọn ảnh đại diện" onPress={onClose} />
        <SafeAreaView edges={['bottom']} style={[s.sheet, { backgroundColor: C.surface, borderColor: C.border }]} accessibilityViewIsModal>
          <View style={[s.handle, { backgroundColor: C.border }]} />
          <Text style={[s.title, { color: C.text }]}>Ảnh đại diện</Text>
          <Text style={[s.description, { color: C.textSecondary }]}>Chọn một bức ảnh để mọi người dễ nhận ra bạn.</Text>
          {[
            ['camera-outline', 'Chụp ảnh mới', 'Sử dụng máy ảnh của điện thoại', onCamera],
            ['images-outline', 'Chọn từ thư viện', 'Chọn ảnh có sẵn trên thiết bị', onLibrary],
          ].map(([icon, label, description, action]) => (
            <Pressable key={label} accessibilityRole="button" style={[s.option, { borderColor: C.border }]} onPress={action}>
              <View style={[s.icon, { backgroundColor: C.brandTint }]}><Ionicons name={icon} size={24} color={C.brand} /></View>
              <View style={{ flex: 1 }}><Text style={[s.label, { color: C.text }]}>{label}</Text><Text style={[s.caption, { color: C.textSecondary }]}>{description}</Text></View>
              <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" onPress={onClose} style={s.cancel}><Text style={[s.label, { color: C.textSecondary }]}>Hủy</Text></Pressable>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { padding: spacing.xl, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, borderWidth: 1, gap: spacing.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  handle: { width: 40, height: 4, borderRadius: radius.pill, alignSelf: 'center', marginBottom: spacing.sm },
  title: { ...typography.title },
  description: { ...typography.body, marginBottom: spacing.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderWidth: 1, borderRadius: radius.control, padding: spacing.md, minHeight: 76 },
  icon: { width: componentSize.touch, height: componentSize.touch, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  label: { ...typography.label },
  caption: { ...typography.caption, marginTop: spacing.xs },
  cancel: { minHeight: componentSize.touch, alignItems: 'center', justifyContent: 'center' },
});

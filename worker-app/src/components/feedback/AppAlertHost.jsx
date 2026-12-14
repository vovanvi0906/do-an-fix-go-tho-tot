import React, { useSyncExternalStore } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../theme';
import { componentSize, radius, spacing, typography } from '../../theme/tokens';
import { AppAlert } from './appAlert';

function presentation(alert, C) {
  const title = alert.title.toLocaleLowerCase('vi');
  if (/lỗi|thất bại|không thể|chưa|không hợp lệ|không đủ/.test(title))
    return { icon: 'alert-circle-outline', color: C.danger, background: C.dangerBg };
  if (alert.buttons.some((button) => button.style === 'destructive'))
    return { icon: 'warning-outline', color: C.warning, background: C.warningBg };
  if (/thành công|hoàn tất|cảm ơn|^đã /.test(title))
    return { icon: 'checkmark-circle-outline', color: C.success, background: C.successBg };
  return { icon: 'information-circle-outline', color: C.brand, background: C.brandTint };
}

export default function AppAlertHost({ controller = AppAlert }) {
  const { colors: C } = useAppTheme();
  const { height } = useWindowDimensions();
  const alert = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  if (!alert) return null;
  const tone = presentation(alert, C);
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => controller.dismiss(alert.id)}>
      <View style={[s.overlay, { backgroundColor: C.scrim }]}>
        <Pressable accessible={false} importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={() => controller.dismiss(alert.id)} />
        <View accessibilityViewIsModal style={[s.card, { backgroundColor: C.surface, borderColor: C.border, maxHeight: height * 0.85 }]}>
          <ScrollView bounces={false} contentContainerStyle={s.content}>
            <View style={[s.icon, { backgroundColor: tone.background }]}><Ionicons name={tone.icon} size={30} color={tone.color} /></View>
            <Text accessibilityRole="header" style={[s.title, { color: C.text }]}>{alert.title}</Text>
            {!!alert.message && <Text style={[s.message, { color: C.textSecondary }]}>{alert.message}</Text>}
            <View style={s.actions}>
              {alert.buttons.map((button, index) => {
                const cancel = button.style === 'cancel', danger = button.style === 'destructive';
                return (
                  <Pressable key={`${alert.id}-${index}`} accessibilityRole="button" accessibilityLabel={button.text || 'Đã hiểu'}
                    onPress={() => controller.press(alert.id, index)}
                    style={({ pressed }) => [s.button, {
                      backgroundColor: cancel ? C.disabledBg : danger ? C.dangerBg : C.brand,
                      borderColor: cancel ? C.border : danger ? C.danger : C.brand,
                      opacity: pressed ? 0.75 : 1,
                    }]}>
                    <Text style={[s.buttonText, { color: cancel ? C.textSecondary : danger ? C.danger : C.onBrand }]}>{button.text || 'Đã hiểu'}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.section },
  card: { width: '100%', maxWidth: 420, borderWidth: 1, borderRadius: radius.card, overflow: 'hidden' },
  content: { padding: spacing.section, alignItems: 'center', gap: spacing.md },
  icon: { width: 64, height: 64, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  title: { ...typography.section, fontWeight: '700', textAlign: 'center' },
  message: { ...typography.body, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.md },
  button: { minHeight: componentSize.button, borderRadius: radius.control, borderWidth: 1, padding: spacing.md, alignItems: 'center', justifyContent: 'center' },
  buttonText: { ...typography.label, textAlign: 'center' },
});

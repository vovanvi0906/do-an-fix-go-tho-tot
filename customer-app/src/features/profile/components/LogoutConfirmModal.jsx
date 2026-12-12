import { componentSize, elevation, radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';

export function LogoutConfirmModal({ visible, onCancel, onConfirm }) {
  const { colors } = useAppTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <TouchableOpacity
        nativeID="modal-logout-overlay"
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        activeOpacity={1}
        onPress={onCancel}
      >
        <TouchableOpacity
          nativeID="modal-logout-card"
          accessibilityViewIsModal style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          activeOpacity={1}
          onPress={(e) => {
            if (Platform.OS === 'web') e?.stopPropagation?.();
          }}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.dangerLight }]}>
            <Ionicons name="log-out" size={28} color={colors.danger} />
          </View>
          <Text style={[styles.title, { color: colors.textDark }]}>Đăng xuất tài khoản</Text>
          <Text style={[styles.desc, { color: colors.textSub }]}>
            Bạn có chắc chắn muốn đăng xuất khỏi ứng dụng FIXGO không?
          </Text>
          <View nativeID="modal-logout-actions" style={styles.actionRow}>
            <TouchableOpacity
              nativeID="btn-cancel-logout"
              style={[styles.cancelBtn, { backgroundColor: colors.surfaceMuted }]}
              onPress={onCancel}
              activeOpacity={0.75}
            >
              <Text style={[styles.cancelText, { color: colors.textBody }]}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              nativeID="btn-confirm-logout"
              style={[styles.confirmBtn, { backgroundColor: colors.danger }]}
              onPress={onConfirm}
              activeOpacity={0.8}
            >
              <Text style={[styles.confirmText, { color: colors.onBrand }]}>Đăng xuất</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.section },
  card: {
    width: '100%', maxWidth: 360, borderRadius: radius.card, borderWidth: 1, padding: spacing.section, alignItems: 'center',
    ...elevation.floating,
  },
  iconCircle: { width: 58, height: 58, borderRadius: 29, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.lg },
  title: { fontSize: typography.section.fontSize, fontWeight: '700', marginBottom: spacing.sm, textAlign: 'center' },
  desc: { fontSize: typography.caption.fontSize, textAlign: 'center', lineHeight: typography.caption.lineHeight, marginBottom: spacing.section },
  actionRow: { flexDirection: 'row', gap: spacing.md, width: '100%' },
  cancelBtn: { flex: 1, minHeight: componentSize.button, paddingVertical: spacing.md, borderRadius: radius.control, justifyContent: 'center', alignItems: 'center' },
  cancelText: { fontSize: typography.caption.fontSize, fontWeight: '600' },
  confirmBtn: { flex: 1, minHeight: componentSize.button, paddingVertical: spacing.md, borderRadius: radius.control, justifyContent: 'center', alignItems: 'center' },
  confirmText: { fontSize: typography.caption.fontSize, fontWeight: '600' },
});

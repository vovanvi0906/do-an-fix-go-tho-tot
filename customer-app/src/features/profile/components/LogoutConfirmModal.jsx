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
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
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
              <Text style={styles.confirmText}>Đăng xuất</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: {
    width: '100%', maxWidth: 360, borderRadius: 24, borderWidth: 1, padding: 24, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
  },
  iconCircle: { width: 58, height: 58, borderRadius: 29, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  desc: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  actionRow: { flexDirection: 'row', gap: 12, width: '100%' },
  cancelBtn: { flex: 1, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cancelText: { fontSize: 14.5, fontWeight: '600' },
  confirmBtn: { flex: 1, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  confirmText: { fontSize: 14.5, fontWeight: '600', color: '#FFFFFF' },
});

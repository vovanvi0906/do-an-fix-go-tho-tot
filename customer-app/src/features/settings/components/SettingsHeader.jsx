import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';

export function SettingsHeader({ onBack, saving }) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
      <TouchableOpacity
        nativeID="btn-settings-back"
        style={[styles.backBtn, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
        onPress={onBack}
        activeOpacity={0.7}
      >
        <Ionicons name="chevron-back" size={22} color={colors.textDark} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: colors.textDark }]}>Cài đặt</Text>
      <View style={styles.headerRight}>
        {saving ? <Text style={[styles.savingText, { color: colors.primary }]}>Đang lưu…</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  headerTitle: { fontSize: typography.body.fontSize, fontWeight: '700' },
  headerRight: { width: 64, alignItems: 'flex-end' },
  savingText: { fontSize: typography.caption.fontSize, fontWeight: '600' },
});

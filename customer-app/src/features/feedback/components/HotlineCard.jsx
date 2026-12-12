import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';

export function HotlineCard({ onCall }) {
  const { colors } = useAppTheme();

  return (
    <View nativeID="support-hotline-card" style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.iconCircle, { backgroundColor: colors.tealLight }]}>
        <Ionicons name="headset-outline" size={24} color={colors.teal} />
      </View>
      <View style={styles.info}>
        <Text style={[styles.title, { color: colors.textDark }]}>Tổng đài hỗ trợ 24/7</Text>
        <Text style={[styles.subtitle, { color: colors.textSub }]}>
          Hỗ trợ khẩn cấp & giải đáp tức thì · 1900.6868
        </Text>
      </View>
      <TouchableOpacity
        nativeID="btn-call-hotline"
        activeOpacity={0.8}
        onPress={onCall}
        style={[styles.callBtn, { backgroundColor: colors.teal }]}
      >
        <Ionicons name="call" size={15} color="#FFFFFF" />
        <Text style={styles.callText}>Gọi ngay</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md,
    borderRadius: radius.card, borderWidth: 1, marginBottom: spacing.lg,
  },
  iconCircle: { width: 46, height: 46, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: spacing.none },
  title: { fontSize: typography.body.fontSize, fontWeight: '700' },
  subtitle: { fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  callBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.control,
  },
  callText: { fontSize: typography.caption.fontSize, fontWeight: '700', color: '#FFFFFF' },
});

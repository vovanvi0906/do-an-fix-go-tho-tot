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
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    borderRadius: 20, borderWidth: 1, marginBottom: 16,
  },
  iconCircle: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  title: { fontSize: 15.5, fontWeight: '700' },
  subtitle: { fontSize: 12.5, lineHeight: 17 },
  callBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12,
  },
  callText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});

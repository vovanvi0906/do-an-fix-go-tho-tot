import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from './index';

const THEME_OPTIONS = [
  { key: 'light', label: 'Sáng', icon: 'sunny-outline' },
  { key: 'dark', label: 'Tối', icon: 'moon-outline' },
  { key: 'system', label: 'Hệ thống', icon: 'phone-portrait-outline' },
];

const MODE_LABELS = {
  light: 'Đang dùng giao diện Sáng',
  dark: 'Đang dùng giao diện Tối',
  system: 'Tự động theo thiết bị',
};

export function ThemeModeSelector({ style, showHeader = true, sectionTitle }) {
  const { colors, preference, setThemePreference } = useAppTheme();

  return (
    <View style={style}>
      {sectionTitle ? (
        <Text style={[styles.sectionTitle, { color: colors.textSub }]}>{sectionTitle}</Text>
      ) : null}
      <View
        nativeID="theme-mode-selector"
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
      {showHeader ? (
        <View style={styles.headerRow}>
          <View style={[styles.iconBox, { backgroundColor: colors.indigoLight }]}>
            <Ionicons name="contrast-outline" size={20} color={colors.indigo} />
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.textDark }]}>Giao diện ứng dụng</Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>
              {MODE_LABELS[preference] || MODE_LABELS.system}
            </Text>
          </View>
        </View>
      ) : null}

      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Chọn chế độ giao diện"
        style={[styles.segmentWrap, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}
      >
        {THEME_OPTIONS.map((opt) => {
          const active = preference === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              nativeID={`btn-theme-${opt.key}`}
              accessibilityRole="radio"
              accessibilityLabel={opt.label}
              accessibilityState={{ selected: active, checked: active }}
              activeOpacity={0.75}
              onPress={() => setThemePreference(opt.key)}
              style={[
                styles.segmentItem,
                active && { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons
                name={opt.icon}
                size={15}
                color={active ? '#FFFFFF' : colors.textSub}
              />
              <Text style={[styles.segmentText, { color: active ? '#FFFFFF' : colors.textBody }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 12.5, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.6, marginBottom: 8, marginLeft: 4,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600' },
  subtitle: { fontSize: 12.5 },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
  },
  segmentText: { fontSize: 13, fontWeight: '600' },
});

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';

export function ProfileMenuSection({ title, items, onItemPress, danger = false, containerID }) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.sectionWrapper}>
      {title ? <Text style={[styles.sectionTitle, { color: colors.textSub }]}>{title}</Text> : null}
      <View
        nativeID={containerID}
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: danger ? colors.dangerBorder : colors.border,
          },
        ]}
      >
        {items.map((item, index) => (
          <React.Fragment key={item.id}>
            {index > 0 ? <View style={[styles.divider, { backgroundColor: colors.divider }]} /> : null}
            <TouchableOpacity
              nativeID={item.nativeID}
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => onItemPress(item)}
            >
              <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
                <Ionicons name={item.icon} size={20} color={item.iconColor} />
              </View>
              <View style={styles.textBlock}>
                <Text
                  style={[styles.title, { color: danger ? colors.danger : colors.textDark }]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                {item.subtitle ? (
                  <Text style={[styles.subtitle, { color: colors.textSub }]} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                ) : null}
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={danger ? colors.danger : colors.textMuted}
              />
            </TouchableOpacity>
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrapper: { marginHorizontal: 16, marginBottom: 16 },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
  iconBox: { width: 42, height: 42, borderRadius: 13, justifyContent: 'center', alignItems: 'center' },
  textBlock: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600', includeFontPadding: false },
  subtitle: { fontSize: 12.5, includeFontPadding: false },
  divider: { height: 1, marginLeft: 54 },
});

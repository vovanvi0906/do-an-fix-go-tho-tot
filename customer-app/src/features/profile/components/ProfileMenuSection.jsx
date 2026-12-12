import { radius, spacing, typography } from '../../../theme/tokens';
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
              accessibilityRole="button" accessibilityLabel={item.title}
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

                >
                  {item.title}
                </Text>
                {item.subtitle ? (
                  <Text style={[styles.subtitle, { color: colors.textSub }]} >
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
  sectionWrapper: { marginHorizontal: spacing.lg, marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',

    letterSpacing: 0.6,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, gap: spacing.md },
  iconBox: { width: 42, height: 42, borderRadius: radius.control, justifyContent: 'center', alignItems: 'center' },
  textBlock: { flex: 1, gap: spacing.none },
  title: { fontSize: typography.body.fontSize, fontWeight: '600', flexShrink: 1 },
  subtitle: { fontSize: typography.caption.fontSize, flexShrink: 1 },
  divider: { height: 1, marginLeft: spacing.touch },
});

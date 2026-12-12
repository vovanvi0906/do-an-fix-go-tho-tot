import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAppTheme } from '../../../theme';

export function SettingsSectionCard({ title, children }) {
  const { colors } = useAppTheme();
  const items = React.Children.toArray(children).filter(Boolean);

  return (
    <View style={styles.section}>
      {title ? <Text style={[styles.sectionTitle, { color: colors.textSub }]}>{title}</Text> : null}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {items.map((child, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 ? <View style={[styles.divider, { backgroundColor: colors.divider }]} /> : null}
            {child}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    textTransform: 'uppercase',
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
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  divider: { height: 1, marginLeft: spacing.touch },
});

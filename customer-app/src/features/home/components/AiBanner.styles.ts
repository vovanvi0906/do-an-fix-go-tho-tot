import { StyleSheet } from 'react-native';
import { radius, spacing, typography } from '../../../theme/tokens';
import type { lightColors } from '../../../theme/palettes';

export const createAiBannerStyles = (colors: typeof lightColors) => StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.brand + '55',
    borderRadius: 20, padding: spacing.lg, gap: spacing.lg, overflow: 'hidden' },
  ambient: { position: 'absolute', top: -85, right: -70, width: 200, height: 200, borderRadius: 100, backgroundColor: colors.brandTint, opacity: 0.6 },
  heading: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  icon: { backgroundColor: colors.brandTint, borderRadius: radius.control, padding: spacing.md },
  copy: { flex: 1, gap: spacing.xs },
  title: { ...typography.section, color: colors.text },
  subtitle: { ...typography.body, color: colors.textSecondary },
  caption: { ...typography.caption, color: colors.textSecondary },
});

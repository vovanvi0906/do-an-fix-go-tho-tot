import { StyleSheet } from 'react-native';
import { componentSize, radius, spacing, typography } from '../../theme/tokens';
export const createStyles = (C) => StyleSheet.create({
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  eyebrow: {
    ...typography.caption,
    letterSpacing: 1.2,
    fontWeight: "700",
    color: C.green,
  },
  title: { ...typography.title, color: C.ink },
  body: { ...typography.body, color: C.muted },
  section: {
    ...typography.section,
    fontWeight: "700",
    color: C.ink,
    letterSpacing: -0.3,
  },
  card: {
    backgroundColor: C.paper,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: C.line,
    padding: spacing.lg,
  },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    paddingVertical: spacing.md,
  },
  icon: {
    height: componentSize.touch,
    width: componentSize.touch,
    borderRadius: radius.control,
    backgroundColor: C.mint,
    justifyContent: "center",
    alignItems: "center",
  },
  rowTitle: { ...typography.label, color: C.ink },
  button: {
    minHeight: componentSize.button,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: C.primary,
    borderRadius: radius.control,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});


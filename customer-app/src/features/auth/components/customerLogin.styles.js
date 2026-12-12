import { StyleSheet } from 'react-native';
import { spacing } from '../../../theme/tokens';

export const createLoginStyles = colors => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  safeArea: { flex: 1 },
  flex1: { flex: 1 },
  launchScreen: { flex: 1, backgroundColor: colors.canvas, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg, gap: spacing.section },
  logo: { width: 96, height: 96, resizeMode: 'contain' },
});

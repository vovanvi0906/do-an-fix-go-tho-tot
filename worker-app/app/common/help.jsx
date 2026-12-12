import { spacing, typography } from '../../src/theme/tokens';
import { useAppTheme } from '../../src/theme';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function TrgipHtrHelpScreen() {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Màn hình: Trợ giúp & Hỗ trợ (Help)</Text>
      <Text style={styles.subtitle}>FAQ, chính sách, liên hệ hỗ trợ trung tâm</Text>
    </View>
  );
}

const createStyles = (C) => StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: C.bg,
    padding: spacing.xl,
  },
  title: {
    fontSize: typography.section.fontSize,
    fontWeight: '700',
    color: C.ink,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.caption.fontSize,
    color: C.muted,
    textAlign: 'center',
  },
});

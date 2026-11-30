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
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: C.ink,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: C.muted,
    textAlign: 'center',
  },
});

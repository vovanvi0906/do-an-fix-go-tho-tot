import { radius, spacing, typography } from '../../../theme/tokens';
import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View, Text } from 'react-native';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSupportTheme } from '../hooks/useSupportTheme';

// Shared shell: native header (back button), keyboard avoidance, pull-to-refresh, optional sticky footer.
export function SupportScreen({ title, nativeID, children, footer, refreshing, onRefresh }) {
  const { C } = useSupportTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <Stack.Screen options={{ headerShown: true, title, headerStyle: { backgroundColor: C.paper }, headerTintColor: C.ink, headerTitleStyle: { fontWeight: '700' }, headerShadowVisible: false }} />
      <ScrollView nativeID={nativeID} keyboardShouldPersistTaps="handled" style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 20 }}
        refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={C.green} /> : undefined}>
        {children}
      </ScrollView>
      {footer ? (
        <View style={{ padding: spacing.md, paddingBottom: Math.max(insets.bottom, 12), borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.paper }}>{footer}</View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function SectionTitle({ children, right }) {
  const { C } = useSupportTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: -8 }}>
      <Text accessibilityRole="header" style={{ fontSize: typography.section.fontSize, fontWeight: '700', color: C.ink }}>{children}</Text>
      {right}
    </View>
  );
}

export function InlineError({ message, onRetry }) {
  const { C } = useSupportTheme();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={{ padding: spacing.md, borderRadius: radius.control, backgroundColor: C.errorBg, gap: spacing.xs }}>
      <Text style={{ fontSize: typography.caption.fontSize, color: C.error }}>{message}</Text>
      {onRetry ? <Text accessibilityRole="button" onPress={onRetry} style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: C.error }}>Thử lại</Text> : null}
    </View>
  );
}

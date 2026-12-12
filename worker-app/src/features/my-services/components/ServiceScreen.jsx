import { spacing } from '../../../theme/tokens';
import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from 'react-native';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWorkerUI } from '../../workbench/WorkerUI';

// Native header with back button, pull-to-refresh and an optional sticky footer action.
export function ServiceScreen({ title, nativeID, children, footer, refreshing, onRefresh }) {
  const { C } = useWorkerUI();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ headerShown: true, title, headerStyle: { backgroundColor: C.paper }, headerTintColor: C.ink, headerTitleStyle: { fontWeight: '700' }, headerShadowVisible: false }} />
      <ScrollView nativeID={nativeID} keyboardShouldPersistTaps="handled" style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 16 }}
        refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={C.green} /> : undefined}>
        {children}
      </ScrollView>
      {footer ? <View style={{ padding: spacing.md, paddingBottom: Math.max(insets.bottom, 12), borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.paper }}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

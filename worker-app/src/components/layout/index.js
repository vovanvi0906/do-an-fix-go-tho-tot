import React from 'react';
import { ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useWorkerUI } from '../../features/workbench/WorkerUI';

export function ScreenContainer({ children, nativeID }) {
  const { C, u } = useWorkerUI();
  const insets = useSafeAreaInsets();
  return <ScrollView keyboardShouldPersistTaps="handled" nativeID={nativeID} style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, gap: 22 }}>
    {children}
  </ScrollView>;
}
export function ScreenHeader({ title }) {
  const { C, u } = useWorkerUI();
  const router = useRouter();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.canGoBack() ? router.back() : router.replace('/(worker)/(tabs)/profile')} style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
      <ArrowLeft size={24} color={C.ink} />
    </TouchableOpacity>
    <Text accessibilityRole="header" style={[u.section, { fontSize: 24, flex: 1 }]}>{title}</Text>
  </View>;
}

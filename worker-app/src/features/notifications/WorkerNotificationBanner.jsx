import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Bell, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../../theme';
import { useWorkerNotifications } from './WorkerNotificationsContext';
import {
  notificationService,
  notificationDestination,
} from './notificationService';
export function WorkerNotificationBanner() {
  const { banner, dismiss, refresh } = useWorkerNotifications(),
    { colors: C } = useAppTheme(),
    insets = useSafeAreaInsets(),
    router = useRouter();
  if (!banner) return null;
  const open = async () => {
    dismiss();
    try {
      await notificationService.read(banner.id);
      await refresh();
    } catch {
      /* Opening the destination does not falsely mark the message read. */
    }
    router.push(notificationDestination(banner));
  };
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        top: insets.top + 8,
        left: 12,
        right: 12,
        zIndex: 100,
        elevation: 16,
        backgroundColor: C.paper,
        borderColor: C.green,
        borderWidth: 1,
        borderRadius: 18,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <Bell size={22} color={C.green} />
      <TouchableOpacity
        accessibilityRole="button"
        onPress={open}
        style={{ flex: 1, paddingVertical: 4 }}
      >
        <Text style={{ color: C.ink, fontSize: 14, fontWeight: '700' }}>
          {banner.title}
        </Text>
        <Text
          numberOfLines={2}
          style={{ color: C.muted, fontSize: 12, marginTop: 4 }}
        >
          {banner.body}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Đóng thông báo"
        onPress={dismiss}
        style={{ padding: 10 }}
      >
        <X size={18} color={C.muted} />
      </TouchableOpacity>
    </View>
  );
}

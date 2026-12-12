import { useAppTheme } from '../../../src/theme';
import React from 'react';
import { Tabs } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Briefcase, Wallet, Bell, User } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { useWorkerNotifications } from '../../../src/features/notifications/WorkerNotificationsContext';
const screens = [
  ['index', 'Bàn làm việc', 'Trang chủ', Home, 'workbench'],
  ['jobs', 'Công việc', 'Công việc', Briefcase, 'jobs'],
  ['earnings', 'Thu nhập', 'Thu nhập', Wallet, 'earnings'],
  ['notifications', 'Thông báo', 'Thông báo', Bell, 'notifications'],
  ['profile', 'Tài khoản', 'Tài khoản', User, 'profile'],
];
export default function WorkerTabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors: C, isDark } = useAppTheme();
  const { unreadCount } = useWorkerNotifications();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: C.bg },
          tabBarActiveTintColor: C.green,
          tabBarInactiveTintColor: C.muted,
          tabBarHideOnKeyboard: true,
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginTop: 4 },
          tabBarItemStyle: { paddingTop: 9 },
          tabBarStyle: {
            height: 72 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 8),
            backgroundColor: C.paper,
            borderTopWidth: 1,
            borderTopColor: C.line,
            elevation: 0,
          },
        }}
      >
        {screens.map(([name, title, label, Icon, id]) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              tabBarLabel: label,
              tabBarBadge:
                name === 'notifications' && unreadCount > 0
                  ? unreadCount > 99
                    ? '99+'
                    : unreadCount
                  : undefined,
              tabBarBadgeStyle: {
                backgroundColor: C.error,
                color: C.bg,
                fontSize: 10,
              },
              tabBarIcon: ({ color, focused }) => (
                <View style={{ width: 48, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? C.mint : 'transparent' }}>
                  <Icon color={color} size={21} strokeWidth={focused ? 2.3 : 1.8} />
                </View>
              ),
              tabBarButton: (props) => (
                <Pressable {...props} nativeID={`worker-bottom-tab-${id}`} />
              ),
            }}
          />
        ))}
      </Tabs>
    </>
  );
}

import { componentSize, radius, spacing } from '../../src/theme/tokens';
import React from 'react';
import { View, Text, Switch, Image, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Redirect } from 'expo-router';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import { MapPin, Camera, Bell, Volume2, Vibrate, Sun, Moon, Monitor, Check } from 'lucide-react-native';
import { useAuth } from '../../src/features/auth';
import { useWorkerSettings } from '../../src/features/settings/useWorkerSettings';
import { ScreenContainer, ScreenHeader } from '../../src/components/layout';
import { Card, Row, Section, Button, useWorkerUI } from '../../src/features/workbench/WorkerUI';

function Toggle({ icon: Icon, title, description, value, disabled, onChange }) {
  const { C, u } = useWorkerUI();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, minHeight: 64 }}>
    <View style={u.icon}><Icon size={22} color={C.green} /></View>
    <View style={{ flex: 1, gap: spacing.xs }}><Text style={u.rowTitle}>{title}</Text><Text style={u.body}>{description}</Text></View>
    <Switch accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} value={value} onValueChange={onChange} trackColor={{ false: C.line, true: C.green }} thumbColor={C.paper} style={{ minWidth: 48, minHeight: componentSize.touch }} />
  </View>;
}
const Divider = () => { const { C } = useWorkerUI(); return <View style={{ height: 1, backgroundColor: C.line }} />; };
const themeOptions = [
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
  { value: 'system', label: 'Theo hệ thống', icon: Monitor },
];
function ThemeOptions({ value, disabled, onChange }) {
  const { C, u } = useWorkerUI();
  return <View accessibilityRole="radiogroup" accessibilityLabel="Chế độ giao diện">
    {themeOptions.map(({ value: option, label, icon: Icon }, index) => <React.Fragment key={option}>
      {index > 0 ? <Divider /> : null}
      <TouchableOpacity accessibilityRole="radio" accessibilityLabel={label} aria-checked={value === option} accessibilityState={{ checked: value === option, disabled }} disabled={disabled} onPress={() => onChange(option)} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, minHeight: componentSize.input }}>
        <View style={u.icon}><Icon size={22} color={C.green} /></View>
        <Text style={[u.rowTitle, { flex: 1 }]}>{label}</Text>
        {value === option ? <Check size={22} color={C.green} /> : null}
      </TouchableOpacity>
    </React.Fragment>)}
  </View>;
}
export default function WorkerSettingsScreen() {
  const { C, u } = useWorkerUI();
  const { user, isLoading } = useAuth();
  const state = useWorkerSettings();
  if (isLoading) return <ActivityIndicator accessibilityLabel="Đang tải phiên đăng nhập" />;
  if (!user || user.role?.toUpperCase() !== 'WORKER') return <Redirect href="/(auth)/login-worker" />;
  const version = Application.nativeApplicationVersion || Constants.expoConfig?.version;
  const build = Application.nativeBuildVersion;
  const disabled = state.loading || state.saving || !!state.error;
  return <ScreenContainer nativeID="worker-settings-screen">
    <ScreenHeader title="Cài đặt" />
    <Section title="Thông báo" />
    <Card style={{ gap: spacing.sm, borderRadius: radius.card }}>
      <Text style={u.rowTitle}>Yêu cầu mới luôn hiển thị khi đang nhận đơn</Text>
      <Text style={u.body}>Popup nhận đơn và cập nhật công việc vẫn hoạt động khi tắt âm thanh hoặc rung. Trạng thái nhận đơn được quản lý tại Trang chủ.</Text>
      <Text style={u.body}>Thông báo hiện cập nhật khi ứng dụng kết nối; chưa hỗ trợ thông báo đẩy hoặc tùy chọn theo loại. Cập nhật công việc và thu nhập vẫn được tải từ máy chủ.</Text>
    </Card>
    <Section title="Giao diện" />
    <Card style={{ paddingVertical: spacing.xs, borderRadius: radius.card }}>
      <ThemeOptions value={state.settings.theme || 'system'} disabled={disabled} onChange={value => state.updateSetting('theme', value)} />
      <Text style={[u.body, { paddingBottom: spacing.md }]}>Áp dụng cho toàn ứng dụng và lưu trên thiết bị này. Chọn “Theo hệ thống” để tự đổi theo cài đặt thiết bị.</Text>
    </Card>
    <Section title="Âm thanh và rung" />
    <Card style={{ paddingVertical: spacing.xs, borderRadius: radius.card }}>
      {state.loading ? <ActivityIndicator accessibilityLabel="Đang tải cài đặt" color={C.green} /> : null}
      <Toggle icon={Volume2} title="Âm thanh thông báo" description="Âm báo một lần khi có yêu cầu mới trong ứng dụng" value={state.settings.notificationSound} disabled={disabled} onChange={value => state.updateSetting('notificationSound', value)} />
      <Divider />
      <Toggle icon={Vibrate} title="Rung khi có đơn mới" description="Rung một lần khi nhận yêu cầu mới" value={state.settings.newOrderVibration} disabled={disabled} onChange={value => state.updateSetting('newOrderVibration', value)} />
      <Text style={[u.body, { paddingBottom: spacing.md }]}>Lưu trên thiết bị này, áp dụng cho mọi tài khoản. Hoạt động cả khi mất mạng và tuân theo cài đặt âm thanh của thiết bị.</Text>
      {state.saving ? <Text accessibilityLiveRegion="polite" style={u.body}>Đang lưu…</Text> : null}
    </Card>
    {state.error ? <Card><Text accessibilityRole="alert" style={u.body}>{state.error}</Text><Button onPress={state.load}>Thử lại</Button></Card> : null}
    <Section title="Quyền ứng dụng" />
    <Card style={{ paddingVertical: spacing.xs, borderRadius: radius.card }}>
      <Row icon={MapPin} title="Vị trí" subtitle={`${state.locationStatus}\nVị trí được sử dụng để tìm công việc phù hợp, hỗ trợ di chuyển và xác nhận địa điểm làm việc.`} onPress={state.permissionBusy ? undefined : () => state.handlePermissionPress('location')} />
      <Divider />
      <Row icon={Camera} title="Camera" subtitle={`${state.cameraStatus}\nĐăng ký, xác thực khuôn mặt và chụp bằng chứng công việc.`} onPress={state.permissionBusy ? undefined : () => state.handlePermissionPress('camera')} />
      <Divider />
      <Row icon={Bell} title="Thông báo của thiết bị" subtitle={`${state.notificationStatus}\nQuyền của thiết bị được quản lý riêng. Ứng dụng hiện chưa gửi thông báo đẩy.`} onPress={state.permissionBusy ? undefined : () => state.handlePermissionPress('notification')} />
      {state.permissions.notification?.status === 'denied' ? <Text style={[u.body, { color: C.amber }]}>Quyền thông báo đang bị từ chối trên thiết bị.</Text> : null}
      {state.permissionError ? <Text accessibilityRole="alert" style={u.body}>{state.permissionError}</Text> : null}
      {state.permissionBusy ? <ActivityIndicator accessibilityLabel="Đang kiểm tra quyền" /> : null}
    </Card>
    <Section title="Bảo mật và dữ liệu" />
    <Card style={{ gap: spacing.sm, borderRadius: radius.card }}>
      <Text style={u.rowTitle}>Mật khẩu và quyền riêng tư</Text>
      <Text style={u.body}>Đổi mật khẩu trong ứng dụng và chính sách quyền riêng tư sẽ được bổ sung khi hệ thống hỗ trợ.</Text>
    </Card>
    <Section title="Thông tin ứng dụng" />
    <View style={{ alignItems: 'center', gap: spacing.sm }}>
      <Image source={require('../../assets/favicon.png')} accessibilityLabel="Logo FixGo" style={{ width: 56, height: 56, borderRadius: radius.control }} />
      <Text style={u.rowTitle}>FixGo Worker</Text>
      <Text style={u.body}>{version ? `Phiên bản ${version}` : 'Chưa xác định phiên bản'}{build ? ` · Build ${build}` : ''}</Text>
    </View>
  </ScreenContainer>;
}

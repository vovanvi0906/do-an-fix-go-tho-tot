import React from 'react';
import { View, Text, TouchableOpacity, Modal, Image, StyleSheet, Linking } from 'react-native';
import { CameraView } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

export function EvidenceCameraModal({ visible, title, uri, reviewing, busy, ready, permission, askPermission,
  cameraRef, onReady, onError, error, onClose, onCapture, onRetake, onConfirm, confirmLabel }) {
  return <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={busy ? () => {} : onClose}>
    <SafeAreaView style={s.screen}>
      <View style={s.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Đóng máy ảnh" disabled={busy} onPress={onClose} style={s.iconButton}>
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={s.heading}><Text style={s.title}>{reviewing ? 'Kiểm tra ảnh' : title}</Text><Text style={s.subtitle}>{reviewing ? 'Ảnh cần rõ nét và thấy đầy đủ khu vực sửa chữa' : 'Giữ máy chắc tay · Chọn nơi đủ sáng'}</Text></View>
      </View>
      <View style={s.viewport}>
        {reviewing && uri ? <Image source={{ uri }} resizeMode="contain" style={StyleSheet.absoluteFillObject} /> : permission?.granted ?
          <CameraView ref={cameraRef} style={StyleSheet.absoluteFillObject} facing="back" mode="picture" onCameraReady={onReady} onMountError={onError} /> :
          <View style={s.permission}>
            <Ionicons name="camera-outline" size={48} color="#FFFFFF" />
            <Text style={s.title}>Cho phép sử dụng máy ảnh</Text>
            <Text style={s.subtitle}>Chụp ảnh hiện trạng để khách kiểm tra kết quả công việc.</Text>
            <TouchableOpacity accessibilityRole="button" style={s.primary} onPress={async () => {
              try { if (permission?.canAskAgain === false) await Linking.openSettings(); else await askPermission(); } catch (_) { onError(); }
            }}><Text style={s.primaryText}>{permission?.canAskAgain === false ? 'Mở cài đặt' : 'Cho phép máy ảnh'}</Text></TouchableOpacity>
          </View>}
        {!reviewing && permission?.granted ? <View pointerEvents="none" style={s.guide}><View style={s.guideFrame} /><Text style={s.guideText}>Đưa toàn bộ khu vực sửa chữa vào khung</Text></View> : null}
      </View>
      <View style={s.footer}>
        {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
        {reviewing ? <>
          <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={onConfirm} style={[s.primary, busy && s.disabled]}><Text style={s.primaryText}>{busy ? 'Đang gửi…' : confirmLabel}</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={onRetake} style={s.retake}><Text style={s.retakeText}>Chụp lại</Text></TouchableOpacity>
        </> : <>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Chụp ảnh" disabled={!ready || busy || !permission?.granted} onPress={onCapture} style={[s.shutter, (!ready || busy) && s.disabled]}><View style={s.shutterInner} /></TouchableOpacity>
          <Text style={s.shutterText}>{busy ? 'Đang chụp…' : !ready ? 'Đang chuẩn bị máy ảnh…' : 'Chụp ảnh'}</Text>
        </>}
      </View>
    </SafeAreaView>
  </Modal>;
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#080D0B' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  iconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF18', justifyContent: 'center', alignItems: 'center' },
  heading: { flex: 1, gap: 4 }, title: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  subtitle: { color: '#B8C5BF', fontSize: 12, lineHeight: 18 },
  viewport: { flex: 1, backgroundColor: '#000000', overflow: 'hidden' },
  guide: { flex: 1, padding: 28, justifyContent: 'center', gap: 18 },
  guideFrame: { width: '100%', aspectRatio: 1, borderWidth: 1, borderColor: '#FFFFFF90', borderRadius: 24 },
  guideText: { color: '#FFFFFF', textAlign: 'center', fontSize: 13, backgroundColor: '#00000080', padding: 10, borderRadius: 12 },
  footer: { padding: 20, gap: 12, alignItems: 'center' },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF' },
  shutterText: { color: '#FFFFFF', fontSize: 13 },
  primary: { width: '100%', backgroundColor: '#72D4B2', padding: 17, borderRadius: 16, alignItems: 'center' },
  primaryText: { color: '#0C3023', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  retake: { minHeight: 44, justifyContent: 'center' }, retakeText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  disabled: { opacity: 0.45 }, error: { color: '#FFB4A9', fontSize: 13, lineHeight: 18 },
  permission: { flex: 1, padding: 24, gap: 20, alignItems: 'center', justifyContent: 'center' },
});

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Linking,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../theme';
import { spacing, radius, componentSize, typography } from '../../../theme/tokens';
import { resolveBookingLocation, validBookingCoordinates } from '../services/bookingLocation';
import { bookingPinMapHtml } from './bookingPinMapHtml';

export default function BookingLocationPicker({ visible, initial, address, onClose, onConfirm, title = 'Điểm nhận thợ', confirmLabel = 'Xác nhận điểm nhận thợ' }) {
  const { colors: C } = useAppTheme();
  const gpsController = useRef(null);
  const web = useRef(null),
    session = useRef(0),
    gpsRequest = useRef(0);
  const [point, setPoint] = useState(null),
    [addressDraft, setAddressDraft] = useState('');
  const [error, setError] = useState(''),
    [errorCode, setErrorCode] = useState(''),
    [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false),
    [mapError, setMapError] = useState(false),
    [revision, setRevision] = useState(0);
  const validInitial = validBookingCoordinates(initial?.lat, initial?.lng) ? initial : null;
  // Freeze the document during selection. GPS may resolve before the WebView is ready.
  const source = useMemo(() => ({ html: bookingPinMapHtml(validInitial) }), [visible, revision]);
  const currentSession = (token) => token === session.current;
  const locate = async (token) => {
    const version = ++gpsRequest.current;
    gpsController.current?.abort();
    const controller = new AbortController();
    gpsController.current = controller;
    setBusy(true);
    setError('');
    setErrorCode('');
    try {
      const next = await resolveBookingLocation({ details: true, signal: controller.signal });
      if (!currentSession(token) || version !== gpsRequest.current) return;
      setPoint(next);
    } catch (failure) {
      if (currentSession(token) && version === gpsRequest.current) {
        setError(failure.message);
        setErrorCode(failure.code || '');
      }
    } finally {
      if (currentSession(token) && version === gpsRequest.current) setBusy(false);
    }
  };
  useEffect(() => {
    const token = ++session.current;
    setReady(false);
    setMapError(false);
    setError('');
    setErrorCode('');
    setBusy(false);
    if (visible) {
      Keyboard.dismiss();
      setPoint(validInitial);
      setAddressDraft(address || '');
      if (!validInitial) void locate(token);
    }
    return () => {
      ++session.current;
      gpsController.current?.abort();
      ++gpsRequest.current;
    };
  }, [visible]);
  useEffect(() => {
    if (ready && point)
      web.current?.injectJavaScript(
        `window.setPin(${point.lat},${point.lng},${point.source === 'gps' ? point.accuracy || 0 : 0});true;`,
      );
  }, [ready, point]);
  useEffect(() => {
    if (!visible || ready) return;
    const timer = setTimeout(() => setMapError(true), 15000);
    return () => clearTimeout(timer);
  }, [visible, ready, revision]);
  const coarse = point?.source === 'gps' && point.accuracy > 35;
  const canConfirm = !!point && !!addressDraft.trim() && !busy && !coarse && ready && !mapError;
  const close = () => {
    Keyboard.dismiss();
    onClose();
  };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={[s.screen, { backgroundColor: C.canvas }]}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={s.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng bản đồ chọn vị trí"
              onPress={close}
              style={[s.iconButton, { backgroundColor: C.surface, borderColor: C.border }]}
            >
              <Ionicons name="arrow-back" size={22} color={C.text} />
            </Pressable>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[s.title, { color: C.text }]}>{title}</Text>
              <Text style={[s.caption, { color: C.textMuted }]}>
                Chọn đúng số nhà hoặc cổng đón
              </Text>
            </View>
          </View>
          <View style={[s.map, { borderColor: C.border, backgroundColor: C.surface }]}>
            {visible && (
              <WebView
                key={revision}
                ref={web}
                source={source}
                style={{ flex: 1 }}
                onError={() => setMapError(true)}
                onMessage={(event) => {
                  try {
                    const data = JSON.parse(event.nativeEvent.data);
                    if (data.type === 'ready') {
                      setReady(true);
                      setMapError(false);
                      return;
                    }
                    if (validBookingCoordinates(data.lat, data.lng)) {
                      ++gpsRequest.current;
                      gpsController.current?.abort();
                      setReady(true);
                      setMapError(false);
                      setBusy(false);
                      setError('');
                      setErrorCode('');
                      const next = { lat: data.lat, lng: data.lng, source: 'map' };
                      setPoint(next);
                    }
                  } catch {
                    /* Ignore messages unrelated to map selection. */
                  }
                }}
              />
            )}
            <View pointerEvents="none" style={[s.mapHint, { backgroundColor: C.surface }]}>
              <Ionicons name="hand-left-outline" size={14} color={C.brand} />
              <Text style={[s.caption, { color: C.textSecondary }]}>
                Chạm bản đồ hoặc kéo ghim để chọn
              </Text>
            </View>
            {mapError && (
              <View style={[s.mapFailure, { backgroundColor: C.surface }]}>
                <Text style={[s.caption, { color: C.textSecondary }]}>Chưa tải được bản đồ</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setReady(false);
                    setMapError(false);
                    setRevision((value) => value + 1);
                  }}
                  style={s.linkButton}
                >
                  <Text style={{ color: C.brand }}>Tải lại bản đồ</Text>
                </Pressable>
              </View>
            )}
          </View>
          <View style={[s.sheet, { backgroundColor: C.surface, borderColor: C.border }]}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={{ flexShrink: 1 }}
              contentContainerStyle={{ gap: spacing.sm }}
            >
              <View style={s.statusRow}>
                <Ionicons
                  name={busy ? 'locate-outline' : point ? 'location-outline' : 'map-outline'}
                  size={18}
                  color={coarse ? C.warning : C.brand}
                />
                <Text
                  accessibilityLiveRegion="polite"
                  style={[s.label, { color: coarse ? C.warning : C.text }]}
                >
                  {busy
                    ? 'Đang tìm vị trí hiện tại…'
                    : coarse
                      ? `GPS chưa chính xác · sai số khoảng ${Math.round(point.accuracy)} m`
                      : point?.source === 'gps'
                        ? `Đã nhận GPS${point.accuracy != null ? ` · sai số khoảng ${Math.round(point.accuracy)} m` : ''}`
                        : point
                          ? 'Đã chọn ghim trên bản đồ'
                          : 'Chưa chọn điểm nhận thợ'}
                </Text>
              </View>
              {coarse && (
                <Text style={[s.caption, { color: C.warning }]}>
                  Bật vị trí chính xác hoặc chạm bản đồ để chọn đúng điểm nhận thợ.
                </Text>
              )}
              <Text style={[s.label, { color: C.text }]}>Địa chỉ nhận thợ</Text>
              <TextInput
                accessibilityLabel="Địa chỉ nhận thợ trên bản đồ"
                placeholder="Nhập số nhà, tên đường, phường / khu vực"
                placeholderTextColor={C.textMuted}
                value={addressDraft}
                onChangeText={setAddressDraft}
                multiline
                style={[
                  s.input,
                  { color: C.text, backgroundColor: C.canvas, borderColor: C.controlBorder },
                ]}
              />
              <Text style={[s.caption, { color: C.textMuted }]}>
                Lưu ý: GPS có thể bị lệch và không xác định chính xác số nhà. Bạn vui lòng nhập đầy
                đủ địa chỉ và kiểm tra, chỉnh ghim tại cổng nhà trước khi xác nhận.
              </Text>
              {!!error && (
                <View style={[s.notice, { backgroundColor: C.warningBg }]}>
                  <Text accessibilityRole="alert" style={[s.caption, { color: C.warning }]}>
                    {error}
                  </Text>
                  {errorCode === 'PERMISSION_BLOCKED' && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => Linking.openSettings()}
                      style={s.linkButton}
                    >
                      <Text style={{ color: C.brand, fontWeight: '600' }}>
                        Mở cài đặt quyền vị trí
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </ScrollView>
            <View style={s.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                style={[
                  s.gpsButton,
                  { borderColor: C.border, backgroundColor: C.brandTint, opacity: busy ? 0.6 : 1 },
                ]}
                onPress={() => void locate(session.current)}
              >
                <Ionicons name="locate-outline" size={18} color={C.brand} />
                <Text style={[s.label, { color: C.brand }]}>
                  {busy ? 'Đang lấy GPS…' : 'Lấy vị trí hiện tại'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={!canConfirm}
                style={[s.primary, { backgroundColor: C.brand, opacity: canConfirm ? 1 : 0.45 }]}
                onPress={() => {
                  Keyboard.dismiss();
                  onConfirm({ lat: point.lat, lng: point.lng, addressText: addressDraft.trim() });
                }}
              >
                <Text style={[s.label, { color: C.onBrand }]}>{confirmLabel}</Text>
                <Ionicons name="arrow-forward" size={18} color={C.onBrand} />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  iconButton: {
    width: componentSize.touch,
    height: componentSize.touch,
    borderRadius: radius.control,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.section, fontWeight: '700' },
  caption: { ...typography.caption },
  label: { ...typography.caption, fontWeight: '600', flexShrink: 1 },
  map: {
    flex: 1,
    minHeight: 150,
    marginHorizontal: spacing.lg,
    borderWidth: 1,
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  mapHint: {
    position: 'absolute',
    bottom: spacing.md,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  mapFailure: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  sheet: {
    flexShrink: 1,
    maxHeight: '55%',
    marginTop: spacing.md,
    borderTopWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    minHeight: componentSize.input,
    borderWidth: 1,
    borderRadius: radius.control,
    padding: spacing.md,
    ...typography.label,
    textAlignVertical: 'center',
  },
  notice: { borderRadius: radius.control, padding: spacing.md, gap: spacing.xs },
  linkButton: { minHeight: componentSize.touch, justifyContent: 'center' },
  actions: { gap: spacing.sm },
  gpsButton: {
    minHeight: componentSize.touch,
    borderWidth: 1,
    borderRadius: radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primary: {
    minHeight: componentSize.button,
    borderRadius: radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
  },
});

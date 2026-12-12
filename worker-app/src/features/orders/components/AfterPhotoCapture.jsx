import { radius, spacing, typography } from '../../../theme/tokens';
import { EVIDENCE_JPEG_QUALITY } from '../evidencePhotoSettings';
import { cropEvidencePhoto } from '../cropEvidencePhoto';
import { EvidenceCameraModal } from './EvidenceCameraModal';
import { useAppTheme } from '../../../theme';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCameraPermissions } from 'expo-camera';
import { orderService } from '../../../services/api/orderService';
import { deleteCaptureFile } from '../../face-verification/utils/captureFiles';
import { faceErrorMessage } from '../../face-verification/utils/faceErrors';

// Scene camera, never the face detector: the photo must show the work after repair.
export function AfterPhotoCapture({ orderId, enabled, onSaved, draft, onRejected, autoOpen = false }) {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const camera = useRef(null), lock = useRef(false), alive = useRef(true), generation = useRef(0);
  const localDraft = useRef({ uri: null, url: null, error: '' });
  // The job owns this RAM-only draft so a refetch/proof refresh can remount the panel safely.
  // It contains scene media, never biometric proof, nonce or embedding.
  const captureDraft = draft || localDraft.current;
  const request = useRef(null);
  const allowed = useRef(enabled); allowed.current = enabled;
  const [permission, askPermission] = useCameraPermissions();
  const [reviewing, setReviewing] = useState(false);
  const [visible, setVisible] = useState(autoOpen), [ready, setReady] = useState(false);
  const [uri, setUri] = useState(captureDraft.uri), [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState('');
  const [error, setError] = useState(captureDraft.error || '');
  useEffect(() => {
    alive.current = true;
    const listener = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        generation.current++; setVisible(false); setReady(false); request.current?.abort();
      }
    });
    return () => {
      alive.current = false; generation.current++; listener.remove(); request.current?.abort();
      if (!draft) void deleteCaptureFile(captureDraft.uri);
    };
  }, [captureDraft, draft]);
  useEffect(() => { if (!enabled) { setVisible(false); setReady(false); } }, [enabled]);
  const take = async () => {
    if (lock.current || !allowed.current || !ready || !camera.current) return;
    const attempt = generation.current;
    lock.current = true; setBusy(true); setError(''); captureDraft.error = '';
    try {
      const photo = await camera.current.takePictureAsync({ quality: EVIDENCE_JPEG_QUALITY, skipProcessing: false });
      if (!alive.current || attempt !== generation.current || !allowed.current) {
        await deleteCaptureFile(photo?.uri); return;
      }
      if (!photo?.uri) throw new Error('CAMERA_CAPTURE_EMPTY');
      const previous = captureDraft.uri;
      captureDraft.uri = photo.uri; captureDraft.url = null; captureDraft.focusPrepared = false;
      setUri(photo.uri); setReviewing(true); setReady(false);
      void deleteCaptureFile(previous);
    } catch (_) {
      if (alive.current && attempt === generation.current) {
        captureDraft.error = 'Chưa chụp được ảnh AFTER. Vui lòng thử lại.'; setError(captureDraft.error);
      }
    } finally { lock.current = false; if (alive.current) { setBusy(false); setBusyLabel(''); } }
  };
  const save = async (selection = null) => {
    if (lock.current || !allowed.current || !captureDraft.uri) return;
    const attempt = generation.current;
    lock.current = true; setBusy(true); setError(''); captureDraft.error = '';
    const controller = new AbortController(); request.current = controller;
    const isCurrent = () => alive.current && attempt === generation.current && !controller.signal.aborted;
    try {
      if (selection?.box && !captureDraft.focusPrepared) {
        const previous = captureDraft.uri;
        setBusyLabel('Đang căn chỉnh ảnh…');
        const croppedUri = await cropEvidencePhoto(previous, selection);
        if (!isCurrent() || !allowed.current) {
          if (croppedUri !== previous) await deleteCaptureFile(croppedUri);
          return;
        }
        captureDraft.uri = croppedUri; captureDraft.url = null; captureDraft.focusPrepared = true;
        setUri(croppedUri);
        if (croppedUri !== previous) void deleteCaptureFile(previous);
      }
      if (!captureDraft.url) {
        setBusyLabel('Đang tải ảnh lên…');
        const response = await orderService.uploadAfterMedia(orderId, captureDraft.uri, controller.signal);
        if (!isCurrent()) return;
        const media = response.data || response;
        if (!media.url?.startsWith('https://')) throw new Error('Storage chưa xác nhận URL ảnh AFTER.');
        captureDraft.url = media.url;
      }
      if (!isCurrent() || !allowed.current) return;
      setBusyLabel('Đang lưu ảnh…');
      const response = await orderService.uploadImage(orderId, { type: 'AFTER', url: captureDraft.url }, controller.signal);
      if (!isCurrent()) return;
      if (!response.success || response.image?.orderId !== orderId || response.image.type !== 'AFTER' ||
          response.image.url !== captureDraft.url)
        throw new Error('Máy chủ chưa xác nhận đã lưu ảnh AFTER.');
      const previous = captureDraft.uri;
      captureDraft.uri = null; captureDraft.url = null; captureDraft.error = ''; setUri(null);
      void deleteCaptureFile(previous);
      setVisible(false);
      await onSaved(); // Only a new backend snapshot may enable Start.
    } catch (error) {
      if (isCurrent()) {
        captureDraft.error = faceErrorMessage(error, error.message || 'Chưa lưu được ảnh AFTER.');
        setError(`${captureDraft.error} Có thể thử lại hoặc tải lại trạng thái đơn.`);
        // Refresh the order if authorization or the current stage changes.
        if ([400, 401, 403, 409].includes(error.status || error.response?.status))
          onRejected?.(captureDraft.error);
      }
    } finally { lock.current = false; if (alive.current) { setBusy(false); setBusyLabel(''); } }
  };
  return <View style={styles.panel} nativeID="worker-after-panel">
    <Text style={styles.instruction}>{uri ? 'Ảnh đã sẵn sàng. Gửi ảnh để kết thúc và chuyển khách nghiệm thu.' : 'Chụp rõ kết quả sửa chữa, đủ ánh sáng và thấy toàn bộ khu vực đã sửa.'}</Text>
    <TouchableOpacity nativeID="worker-after-open" accessibilityRole="button" disabled={!enabled || busy}
      onPress={() => { if (!allowed.current || lock.current) return; setReady(false); setReviewing(!!uri); setError(''); setVisible(true); }} style={[styles.captureButton, uri && styles.retakeButton, (!enabled || busy) && styles.disabled]}>
      <Ionicons name="camera-outline" size={24} color={uri ? C.ink : C.onPrimary} />
      <Text style={[styles.buttonText, uri && { color: C.ink }]}>{uri ? 'Xem lại hoặc chụp ảnh mới' : 'Chụp ảnh sau khi làm'}</Text>
    </TouchableOpacity>
    {uri && !visible ? <><Image source={{ uri }} style={styles.preview} />
      <TouchableOpacity nativeID="worker-after-save" accessibilityRole="button" disabled={!enabled || busy} onPress={save} style={[styles.captureButton, (!enabled || busy) && styles.disabled]}>
        <Text style={styles.buttonText}>{busy ? 'Đang lưu ảnh…' : 'Gửi ảnh & kết thúc công việc'}</Text>
      </TouchableOpacity></> : null}
    {error && !visible ? <Text accessibilityRole="alert" style={{ color: C.ink }}>{error}</Text> : null}
    <EvidenceCameraModal visible={visible && enabled} title="Ảnh sau khi làm" uri={uri} reviewing={reviewing}
      busy={busy} busyLabel={busyLabel} ready={ready} permission={permission} askPermission={askPermission} cameraRef={camera}
      onReady={() => setReady(true)} onError={() => { setReady(false); setError('Không mở được máy ảnh. Vui lòng thử lại.'); }} error={error}
      onClose={() => setVisible(false)} onCapture={take} onRetake={() => { setReviewing(false); setReady(false); setError(''); }}
      onConfirm={save} focusPrepared={!!captureDraft.focusPrepared} confirmLabel="Gửi ảnh & kết thúc công việc" />
  </View>;
}
const createStyles = (C) => StyleSheet.create({
  panel: { gap: spacing.md, paddingVertical: spacing.sm },
  instruction: { color: C.muted, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  captureButton: { minHeight: 60, padding: spacing.lg, gap: spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: C.primary, borderRadius: radius.control },
  retakeButton: { backgroundColor: C.infoBg },
  buttonText: { flexShrink: 1, color: C.onPrimary, fontSize: typography.body.fontSize, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.5 },
  preview: { width: '100%', height: 180, borderRadius: radius.control },
});

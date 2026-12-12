import { faceErrorMessage, needsNewFaceCapture } from '../utils/faceErrors';
import { deleteCaptureFile } from '../utils/captureFiles';
import * as Crypto from 'expo-crypto';
import { isCurrentFaceProof } from '../services/proof';
import { apiClient } from '../../../services/api/apiClient';
import { useState, useCallback, useRef, useEffect } from 'react';
import { AppState } from 'react-native';
import { serverNow } from '../../../utils/serverClock';
import * as ImagePicker from 'expo-image-picker';

export const useFaceVerification = (orderId, onSuccess, mode = 'daily', { embeddedCamera = false } = {}) => {
  const lock = useRef(false);
  const captureSession = useRef(null);
  const nativeCameraOpen = useRef(false);
  const nativeCameraSuspended = useRef(false);
  const requestKey = useRef(null);
  const generation = useRef(0);
  const pending = useRef(null);
  const [cameraVisible, setCameraVisible] = useState(false);
  const imageRef = useRef(null);
  const [imageUri, setRawImageUri] = useState(null);
  const documentRef = useRef(null), evidenceConsent = useRef(false);
  const [documentUri, setRawDocumentUri] = useState(null);
  const setDocumentUri = useCallback(uri => {
    if (documentRef.current && documentRef.current !== uri) void deleteCaptureFile(documentRef.current);
    documentRef.current = uri; setRawDocumentUri(uri);
  }, []);
  const setImageUri = useCallback(uri => {
    if (imageRef.current && imageRef.current !== uri) void deleteCaptureFile(imageRef.current);
    imageRef.current = uri; setRawImageUri(uri);
  }, []);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [status, setStatus] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [loadingStatus, setLoadingStatus] = useState(true);

  const refresh = useCallback(async () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const attempt = ++generation.current;
    lock.current = false; setIsAnalyzing(false);
    setCameraVisible(false);
    captureSession.current = null; requestKey.current = null;
    setStatus(null); setStatusError(''); setLoadingStatus(true); setImageUri(null);
    setResult(null); setShowModal(false); setDocumentUri(null); evidenceConsent.current = false;
    try {
      const response = await apiClient.get('/workers/me/face/status', { signal: controller.signal, ...(orderId ? { params: { orderId } } : {}) });
      if (attempt === generation.current) setStatus(response.data || response);
    } catch (error) {
      if (attempt === generation.current && !controller.signal.aborted) setStatusError('Không tải được trạng thái xác thực. Kiểm tra kết nối rồi thử lại.');
    } finally {
      if (attempt === generation.current) setLoadingStatus(false);
    }
  }, [orderId]);
  const cancel = useCallback(() => {
    ++generation.current; pending.current?.abort(); captureSession.current = null; requestKey.current = null;
    lock.current = false; setIsAnalyzing(false); setLoadingStatus(false);
    setCameraVisible(false); setImageUri(null); setDocumentUri(null); evidenceConsent.current = false; setResult(null); setShowModal(false); setStatus(null);
  }, []);
  useEffect(() => {
    refresh();
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') {
        if (nativeCameraSuspended.current) { nativeCameraSuspended.current = false; return; }
        if (!nativeCameraOpen.current) refresh();
      } else if (nativeCameraOpen.current) nativeCameraSuspended.current = true;
      else cancel();
    });
    return () => { ++generation.current; pending.current?.abort(); listener.remove(); void deleteCaptureFile(imageRef.current); void deleteCaptureFile(documentRef.current); };
  }, [refresh, cancel, orderId, mode]);

  const report = useCallback((message, retryCapture = false) => {
    setResult({ verified: false, message, retryCapture }); setShowModal(true);
  }, []);
  const takeDocument = useCallback(async consent => {
    if (lock.current) return;
    if (consent !== true) { report('Vui lòng đồng ý lưu tạm ảnh khuôn mặt và giấy tờ trước khi chụp.'); return; }
    const attempt = generation.current;
    lock.current = true; nativeCameraOpen.current = true; setIsAnalyzing(true);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (attempt !== generation.current) return;
      if (!permission.granted) { report('Cần quyền camera để chụp giấy tờ.'); return; }
      // Native editor returns the confirmed crop, so preview and upload use the
      // same file. Android keeps a landscape ID-card frame with pan/pinch/resize.
      const capture = await ImagePicker.launchCameraAsync({
        cameraType: ImagePicker.CameraType.back,
        allowsEditing: true,
        aspect: [856, 540],
        quality: .9,
      });
      if (attempt !== generation.current) { void deleteCaptureFile(capture.assets?.[0]?.uri); return; }
      if (!capture.canceled && capture.assets?.[0]?.uri) {
        setDocumentUri(capture.assets[0].uri); setImageUri(null);
        captureSession.current = null; requestKey.current = null;
      }
    } catch (_) { if (attempt === generation.current) report('Chưa chụp được giấy tờ. Vui lòng thử lại.'); }
    finally { nativeCameraOpen.current = false; if (attempt === generation.current) { lock.current = false; setIsAnalyzing(false); } }
  }, [report, setDocumentUri, setImageUri]);
  const takeSelfie = useCallback(async consent => {
    if (lock.current) return;
    if (mode === 'enrollment' && status?.enrollmentMethod === 'REMOTE_IDENTITY_REVIEW' && (consent !== true || !documentRef.current)) {
      report('Đồng ý lưu tạm hai ảnh và chụp mặt giấy tờ có chân dung trước khi chụp khuôn mặt.'); return;
    }
    evidenceConsent.current = mode === 'enrollment' && consent === true;
    // Reuse persisted authorization; do not collect a second face capture for a valid proof.
    if (mode !== 'enrollment' && orderId && status?.canUseOrderProof === true &&
        isCurrentFaceProof(status.orderProof, 'ORDER', orderId)) {
      const current = { verified: true, proof: status.orderProof, message: 'Bằng chứng theo đơn còn hiệu lực. Tiếp tục chụp ảnh BEFORE hoặc bắt đầu công việc.' };
      setResult(current); setShowModal(true); onSuccess?.(current); return;
    }
    // Capture begins only after an authenticated, scoped backend session.
    const saveConsentFirst = mode === 'enrollment' && consent === true && status?.consentRequired === true &&
      !!status.requiredConsentVersion && status.enrollmentStatus !== 'ENROLLED' &&
      status.blockers?.includes('CONSENT_REQUIRED') && status.blockers.every(code => code === 'CONSENT_REQUIRED');
    if (!saveConsentFirst && !(mode === 'enrollment' ? status?.canEnroll : orderId ? status?.canVerifyOrder : status?.canVerifyDaily)) {
      report('Xác thực chưa sẵn sàng. Vui lòng kiểm tra trạng thái đăng ký khuôn mặt.'); return;
    }
    const attempt = generation.current;
    lock.current = true; nativeCameraOpen.current = true; setIsAnalyzing(true);
    try {
      if (saveConsentFirst) {
        const controller = new AbortController(); pending.current = controller;
        await apiClient.post('/workers/me/face/consent', { consent: true, version: status.requiredConsentVersion }, { signal: controller.signal });
        if (attempt !== generation.current) return;
        const response = await apiClient.get('/workers/me/face/status', { signal: controller.signal, ...(orderId ? { params: { orderId } } : {}) });
        if (attempt !== generation.current) return;
        const current = response.data || response; setStatus(current);
        if (current.canEnroll !== true) { report('Chưa đủ điều kiện đăng ký. Kiểm tra trạng thái rồi thử lại.'); return; }
      }
      // Request permission before mounting the embedded camera. Android permission
      // dialogs may suspend the app; preserve this attempt until the dialog returns.
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (attempt !== generation.current) return;
      if (!permission.granted) { report('Cần quyền camera. Bạn có thể cấp quyền trong cài đặt rồi thử lại.'); return; }
      const purpose = mode === 'enrollment' ? 'ENROLLMENT' : orderId ? 'ORDER' : 'DAILY';
      if (captureSession.current && Date.parse(captureSession.current.expiresAt) <= serverNow()) { captureSession.current = null; requestKey.current = null; }
      if (!captureSession.current) {
        requestKey.current ||= Crypto.randomUUID();
        const controller = new AbortController(); pending.current = controller;
        const response = await apiClient.post('/workers/me/face/sessions', { purpose, requestKey: requestKey.current, ...(orderId && purpose === 'ORDER' ? { orderId } : {}) }, { signal: controller.signal });
        if (attempt !== generation.current) return;
        const session = response.data || response;
        if (!session.id || !session.nonce || session.purpose !== purpose || (session.orderId || null) !== (purpose === 'ORDER' ? orderId : null) || !(Date.parse(session.expiresAt) > serverNow())) throw new Error('INVALID_SESSION');
        captureSession.current = session;
      }
      if (embeddedCamera) { setCameraVisible(true); return; }
      const capture = await ImagePicker.launchCameraAsync({ cameraType: ImagePicker.CameraType.front, allowsEditing: false, quality: .8 });
      if (attempt === generation.current && !capture.canceled && capture.assets?.[0]?.uri) setImageUri(capture.assets[0].uri);
    } catch (error) { if (attempt === generation.current) report(faceErrorMessage(error, 'Chưa tạo được phiên hoặc mở camera. Kiểm tra kết nối và thử lại.')); }
    finally { nativeCameraOpen.current = false; if (attempt === generation.current) { lock.current = false; setIsAnalyzing(false); } }
  }, [status, orderId, mode, report, embeddedCamera, onSuccess]);

  const acceptCapture = useCallback(uri => {
    setCameraVisible(false);
    if (!captureSession.current || Date.parse(captureSession.current.expiresAt) <= serverNow()) {
      void deleteCaptureFile(uri); captureSession.current = null; requestKey.current = null;
      report('Phiên chụp đã hết hạn. Vui lòng bắt đầu lượt quét mới.'); return;
    }
    setImageUri(uri);
  }, [report, setImageUri]);
  const closeCamera = useCallback(() => { setCameraVisible(false); }, []);
  const verify = useCallback(async consent => {
    if (lock.current) return;
    if (mode === 'enrollment' && status?.enrollmentMethod === 'REMOTE_IDENTITY_REVIEW' && consent !== true) {
      report('Vui lòng xác nhận đồng ý lưu tạm hai ảnh trước khi gửi hồ sơ.'); return;
    }
    const session = captureSession.current;
    if (!session || !imageUri || Date.parse(session.expiresAt) <= serverNow()) { report('Phiên xác thực chưa sẵn sàng hoặc đã hết hạn. Vui lòng chụp lại.'); return; }
    lock.current = true; setIsAnalyzing(true);
    const attempt = generation.current, controller = new AbortController(); pending.current = controller;
    try {
      const form = new FormData(); form.append('nonce', session.nonce);
      if (mode === 'enrollment' && status?.enrollmentMethod === 'REMOTE_IDENTITY_REVIEW') {
        if (!documentRef.current || evidenceConsent.current !== true) throw new Error('REMOTE_EVIDENCE_REQUIRED');
        const uri = documentRef.current;
        if (uri.startsWith('blob:') || uri.startsWith('data:')) form.append('identityDocument', await (await fetch(uri)).blob(), 'identity-document.jpg');
        else if (/^(file|content):/.test(uri)) form.append('identityDocument', { uri, name: 'identity-document.jpg', type: 'image/jpeg' });
        else throw new Error('LOCAL_CAPTURE_REQUIRED');
        form.append('evidenceConsent', 'true');
      }
      if (imageUri.startsWith('blob:') || imageUri.startsWith('data:')) form.append('image', await (await fetch(imageUri)).blob(), 'capture.jpg');
      else if (/^(file|content):/.test(imageUri)) form.append('image', { uri: imageUri, name: 'capture.jpg', type: 'image/jpeg' });
      else throw new Error('LOCAL_CAPTURE_REQUIRED');
      const response = await apiClient.post(`/workers/me/face/sessions/${session.id}/capture`, form, { signal: controller.signal, headers: { 'Content-Type': 'multipart/form-data' }, timeout: 30000 });
      if (attempt !== generation.current) return;
      const outcome = response.data || response;
      const statusResponse = await apiClient.get('/workers/me/face/status', { signal: controller.signal, ...(orderId ? { params: { orderId } } : {}) });
      if (attempt !== generation.current) return;
      const current = statusResponse.data || statusResponse; setStatus(current);
      let result;
      if (mode === 'enrollment') {
        if (!outcome.enrolled || !['ENROLLED', 'PENDING_IDENTITY_REVIEW'].includes(current.enrollmentStatus) || current.templateVersion !== session.templateVersion) throw new Error('ENROLLMENT_NOT_CONFIRMED');
        result = { enrolled: true, verified: false, trusted: current.enrollmentStatus === 'ENROLLED', message: current.enrollmentStatus === 'PENDING_IDENTITY_REVIEW' ? 'Mẫu và ảnh đối chiếu đã gửi, đang chờ Admin duyệt danh tính. Chưa thể xác thực theo đơn cho đến khi được xác nhận.' : 'Mẫu đã được xác nhận. Xác thực riêng cho từng đơn khi đã đến nơi.' };
      } else {
        const proof = orderId ? current.orderProof : current.dailyProof;
        if (!outcome.verified || outcome.proof?.id !== proof?.id || proof?.templateVersion !== session.templateVersion || !isCurrentFaceProof(proof, orderId ? 'ORDER' : 'DAILY', orderId || null)) throw new Error('PROOF_NOT_CONFIRMED');
        result = { verified: true, proof, message: orderId ? 'Máy chủ đã xác nhận bằng chứng riêng cho công việc này (hiệu lực 5 phút). Quay lại đơn để chụp ảnh BEFORE và bấm Bắt đầu công việc.' : 'Máy chủ đã xác nhận check-in đầu ca.' };
      }
      captureSession.current = null; requestKey.current = null;
      setResult(result); setShowModal(true); setImageUri(null); setDocumentUri(null); evidenceConsent.current = false;
      onSuccess?.(result);
    } catch (error) {
      if (attempt === generation.current && !controller.signal.aborted) {
        const retryCapture = needsNewFaceCapture(error);
        if (retryCapture) {
          // A rejected image must not be sent repeatedly. Network failures keep
          // the original capture/session for an idempotent transport retry.
          captureSession.current = null; requestKey.current = null; setImageUri(null);
        }
        report(faceErrorMessage(error, 'Chưa xác thực được. Kiểm tra kết nối, ánh sáng và thử lại; phiên hết hạn cần chụp lại.'), retryCapture);
      }
    }
    finally { if (attempt === generation.current) { lock.current = false; setIsAnalyzing(false); } }
  }, [imageUri, mode, orderId, report, onSuccess, status?.enrollmentMethod, setDocumentUri]);

  const recordConsent = useCallback(async consent => {
    if (consent !== true || !status?.requiredConsentVersion || lock.current) return;
    lock.current = true; setIsAnalyzing(true);
    const attempt = generation.current, controller = new AbortController(); pending.current = controller;
    try {
      await apiClient.post('/workers/me/face/consent', { consent: true, version: status.requiredConsentVersion }, { signal: controller.signal });
      if (attempt === generation.current) await refresh();
    } catch (_) { if (attempt === generation.current && !controller.signal.aborted) report('Chưa lưu được đồng ý sử dụng dữ liệu. Vui lòng thử lại.'); }
    finally { if (attempt === generation.current) { lock.current = false; setIsAnalyzing(false); } }
  }, [status, refresh, report]);
  const withdraw = useCallback(async () => {
    if (lock.current) return;
    lock.current = true; setIsAnalyzing(true);
    const attempt = generation.current, controller = new AbortController(); pending.current = controller;
    try {
      await apiClient.delete('/workers/me/face/template', { signal: controller.signal });
      if (attempt === generation.current) {
        const refreshPromise = refresh(); const refreshGeneration = generation.current;
        await refreshPromise;
        if (generation.current === refreshGeneration) report('Đã thu hồi đồng ý, xóa mẫu mã hóa và vô hiệu hóa bằng chứng xác thực.');
      }
    } catch (_) { if (attempt === generation.current && !controller.signal.aborted) report('Chưa xóa được đăng ký. Kiểm tra kết nối rồi thử lại.'); }
    finally { if (generation.current === attempt || generation.current === attempt + 1) { lock.current = false; setIsAnalyzing(false); } }
  }, [refresh, report]);

  const preflight = useCallback(async consent => {
    if (lock.current) return;
    if (consent !== true) { report('Vui lòng xác nhận đồng ý trước khi kiểm tra điều kiện.'); return; }
    lock.current = true; setIsAnalyzing(true);
    const attempt = generation.current;
    const controller = new AbortController(); pending.current?.abort(); pending.current = controller;
    try {
      const response = await apiClient.post(`/workers/me/face/${mode === 'reset' ? 'reset' : 'enrollment'}/preflight`, { consent: true }, { signal: controller.signal });
      if (attempt !== generation.current) return;
      const data = response.data || response;
      setStatus(data);
      report(data.canEnroll ? 'Có thể đăng ký. Bấm Chụp ảnh bằng camera để tạo mẫu đầu tiên.' : 'Chưa thể đăng ký. Kiểm tra các điều kiện hiển thị trên màn hình; bước này chưa thu nhận ảnh.');
    } catch (_) {
      if (attempt === generation.current && !controller.signal.aborted) report('Không kiểm tra được điều kiện. Kiểm tra kết nối rồi thử lại.');
    } finally { if (attempt === generation.current) { lock.current = false; setIsAnalyzing(false); } }
  }, [mode, report]);
  const reset = useCallback(() => {
    if (captureSession.current && Date.parse(captureSession.current.expiresAt) <= serverNow()) { captureSession.current = null; requestKey.current = null; setImageUri(null); }
    // Preserve request key/session/capture for an idempotent retry after network failure.
    setShowModal(false); setResult(null);
  }, []);
  return { cameraVisible, acceptCapture, closeCamera, imageUri, documentUri, isAnalyzing, result, showModal, status, statusError, loadingStatus,
    takeDocument, takeSelfie, verify, recordConsent, withdraw, preflight, refresh, cancel, reset };
};

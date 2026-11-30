import { useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { diagnoseIssueImage, type AiDiagnosisResponse, type FocusBox } from '../../../services/api/aiService';

export type AiScanStep = 'idle' | 'focus' | 'scanning' | 'result';

export const SCAN_MESSAGES = [
  'Đang tải & tối ưu hình ảnh...',
  'Đang nhận diện thiết bị bằng AI Vision...',
  'Đang đối chiếu dấu hiệu hư hỏng...',
  'Đang chuẩn bị gợi ý dịch vụ & báo giá...',
];

export function useAiScanFlow(visible: boolean, onClose: () => void) {
  const [modalStep, setModalStep] = useState<AiScanStep>('idle');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [focusSelection, setFocusSelection] = useState<{ box: FocusBox; imgSize: { width: number; height: number } | null } | null>(null);
  const [diagnosisResult, setDiagnosisResult] = useState<AiDiagnosisResponse | null>(null);
  const [statusTextIndex, setStatusTextIndex] = useState(0);
  const scanGeneration = useRef(0);

  useEffect(() => {
    if (!visible) scanGeneration.current += 1;
    return () => { scanGeneration.current += 1; };
  }, [visible]);

  useEffect(() => {
    if (modalStep !== 'scanning') return;
    const timer = setInterval(() => setStatusTextIndex((p) => (p + 1) % SCAN_MESSAGES.length), 850);
    return () => clearInterval(timer);
  }, [modalStep]);

  const handleCloseModal = () => {
    scanGeneration.current += 1;
    setModalStep('idle');
    setSelectedImageUri(null);
    setFocusSelection(null);
    setDiagnosisResult(null);
    setStatusTextIndex(0);
    onClose();
  };

  const startAiScanProcess = async (uri: string, focusBox?: FocusBox | null) => {
    const gen = ++scanGeneration.current;
    setDiagnosisResult(null);
    setSelectedImageUri(uri);
    setModalStep('scanning');
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const startedAt = Date.now();
    try {
      const result = await diagnoseIssueImage(uri, '', {}, focusBox);
      if (gen !== scanGeneration.current) return;
      const waitMs = Math.max(1600 - (Date.now() - startedAt), 0);
      setTimeout(() => {
        if (gen !== scanGeneration.current) return;
        if (result?.imageUrl) setSelectedImageUri(result.imageUrl);
        setDiagnosisResult(result);
        setModalStep('result');
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }, waitMs);
    } catch (error: any) {
      if (gen !== scanGeneration.current) return;
      setDiagnosisResult({ status: 'unavailable', imageUrl: uri, availableCategories: [], availableServices: [], questions: [], categoryName: 'Chọn thiết bị thủ công', notes: 'Không thể phân tích ảnh. Thử lại hoặc chọn danh mục thủ công.' } as unknown as AiDiagnosisResponse);
      setModalStep('result');
      Alert.alert('Không thể phân tích', error?.message || 'Không thể kết nối máy chủ. Vui lòng thử lại sau.');
    }
  };

  const confirmFocusAndScan = (focusBox: FocusBox, imgSize: { width: number; height: number } | null = null) => {
    setFocusSelection({ box: focusBox, imgSize });
    if (selectedImageUri) void startAiScanProcess(selectedImageUri, focusBox);
  };
  const openFocusStep = (uri: string) => { setSelectedImageUri(uri); setFocusSelection(null); setDiagnosisResult(null); setModalStep('focus'); };
  const handleLaunchCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Cấp quyền máy ảnh', 'Vui lòng cấp quyền máy ảnh để chụp ảnh sự cố.');
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (!res.canceled && res.assets?.[0]?.uri) openFocusStep(res.assets[0].uri);
    } catch { Alert.alert('Thông báo', 'Không thể mở máy ảnh. Vui lòng thử chọn ảnh từ thư viện.'); }
  };
  const handleLaunchLibrary = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Cấp quyền thư viện ảnh', 'Vui lòng cấp quyền thư viện để chọn ảnh sự cố.');
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (!res.canceled && res.assets?.[0]?.uri) openFocusStep(res.assets[0].uri);
    } catch { Alert.alert('Thông báo', 'Không thể mở thư viện ảnh.'); }
  };

  return {
    modalStep, setModalStep, selectedImageUri, focusSelection, diagnosisResult, setDiagnosisResult,
    statusTextIndex, handleCloseModal, handleLaunchCamera, handleLaunchLibrary, confirmFocusAndScan,
  };
}

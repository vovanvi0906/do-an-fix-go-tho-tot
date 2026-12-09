import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useScanImagePicker } from './useScanImagePicker';
import { createScanFallback } from '../../../services/api/scanFallback';
import * as Haptics from 'expo-haptics';
import { diagnoseIssueImage, type AiDiagnosisResponse, type FocusBox } from '../../../services/api/aiService';

export type AiScanStep = 'idle' | 'focus' | 'scanning' | 'result';

export const SCAN_MESSAGES = [
  'Đang tải & tối ưu hình ảnh...',
  'Đang nhận diện thiết bị bằng AI Vision...',
  'Đang tìm đối tượng phù hợp...',
  'Đang chuẩn bị kết quả nhận diện...',
];

export function useAiScanFlow(visible: boolean, onClose: () => void) {
  const [modalStep, setModalStep] = useState<AiScanStep>('idle');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [focusSelection, setFocusSelection] = useState<{ box: FocusBox; imgSize: { width: number; height: number } | null } | null>(null);
  const [diagnosisResult, setDiagnosisResult] = useState<AiDiagnosisResponse | null>(null);
  const [statusTextIndex, setStatusTextIndex] = useState(0);
  const scanGeneration = useRef(0);

  useEffect(() => {
    if (!visible) {
      scanGeneration.current += 1;
      setModalStep('idle'); setSelectedImageUri(null); setFocusSelection(null); setDiagnosisResult(null);
    }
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
    setStatusTextIndex(0);
    setModalStep('scanning');
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const result = await diagnoseIssueImage(uri, '', {}, focusBox);
      if (gen !== scanGeneration.current) return;
      if (result?.imageUrl) setSelectedImageUri(result.imageUrl);
      setDiagnosisResult(result);
      setModalStep('result');
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (error: any) {
      if (gen !== scanGeneration.current) return;
      const fallback = await createScanFallback(uri, error);
      if (gen !== scanGeneration.current) return;
      setDiagnosisResult(fallback);
      setModalStep('result');
    }
  };

  const confirmFocusAndScan = (focusBox: FocusBox, imgSize: { width: number; height: number } | null = null) => {
    setFocusSelection({ box: focusBox, imgSize });
    if (selectedImageUri) void startAiScanProcess(selectedImageUri, focusBox);
  };
  const openFocusStep = (uri: string) => { setSelectedImageUri(uri); setFocusSelection(null); setDiagnosisResult(null); setModalStep('focus'); };
  const { handleLaunchCamera, handleLaunchLibrary } = useScanImagePicker(openFocusStep, scanGeneration);

  return {
    modalStep, setModalStep, selectedImageUri, focusSelection, diagnosisResult, setDiagnosisResult,
    statusTextIndex, handleCloseModal, handleLaunchCamera, handleLaunchLibrary, confirmFocusAndScan,
  };
}

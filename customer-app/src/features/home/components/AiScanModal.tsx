import React, { useEffect, useRef } from 'react';
import { View, Modal, Animated, Easing, Platform, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '../../../theme';
import type { AiDiagnosisResponse } from '../../../services/api/aiService';
import { hasConfirmedServiceSelection } from '../../../services/api/confirmedServiceSelection';
import { useAiScanFlow } from '../hooks/useAiScanFlow';
import { AiScanHeader } from './ai-scan/AiScanHeader';
import { AiScanIdleStep } from './ai-scan/AiScanIdleStep';
import { AiScanFocusStep } from './ai-scan/AiScanFocusStep';
import { AiScanScanningStep } from './ai-scan/AiScanScanningStep';
import { AiScanResultStep } from './ai-scan/AiScanResultStep';

interface AiScanModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirmBooking: (diagnosis: AiDiagnosisResponse) => void;
}

const isNative = Platform.OS !== 'web';

export default function AiScanModal({ visible, onClose, onConfirmBooking }: AiScanModalProps) {
  const { colors } = useAppTheme();
  const {
    modalStep, setModalStep, selectedImageUri, focusSelection, diagnosisResult, setDiagnosisResult,
    statusTextIndex, handleCloseModal, handleLaunchCamera, handleLaunchLibrary, confirmFocusAndScan,
  } = useAiScanFlow(visible, onClose);

  const resultFadeAnim = useRef(new Animated.Value(0)).current;
  const resultSlideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (modalStep === 'result') {
      Animated.parallel([
        Animated.timing(resultFadeAnim, { toValue: 1, duration: 320, easing: Easing.out(Easing.ease), useNativeDriver: isNative }),
        Animated.timing(resultSlideAnim, { toValue: 0, duration: 320, easing: Easing.out(Easing.back(1.3)), useNativeDriver: isNative }),
      ]).start();
    } else {
      resultFadeAnim.setValue(0);
      resultSlideAnim.setValue(20);
    }
  }, [modalStep, resultFadeAnim, resultSlideAnim]);

  const handleConfirm = () => {
    if (isNative) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (!diagnosisResult || !hasConfirmedServiceSelection(diagnosisResult)) return;
    onConfirmBooking(diagnosisResult);
    handleCloseModal();
  };

  const isFocus = modalStep === 'focus';

  return (
    <Modal nativeID="modal-ai-diagnosis-container" visible={visible} transparent animationType="slide" onRequestClose={handleCloseModal}>
      <View nativeID="modal-ai-overlay" style={[s.overlay, { backgroundColor: colors.overlay }]}>
        <View
          nativeID="modal-ai-card"
          style={[
            s.sheet,
            isFocus && s.sheetExpanded,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <AiScanHeader step={modalStep} onClose={handleCloseModal} />

          {visible && modalStep === 'idle' ? (
            <AiScanIdleStep onLaunchCamera={handleLaunchCamera} onLaunchLibrary={handleLaunchLibrary} />
          ) : null}

          {modalStep === 'focus' ? (
            <AiScanFocusStep
              imageUri={selectedImageUri}
              onConfirmFocus={confirmFocusAndScan}
              onRetake={() => setModalStep('idle')}
            />
          ) : null}

          {modalStep === 'scanning' ? (
            <AiScanScanningStep
              imageUri={selectedImageUri}
              focusBox={focusSelection?.box}
              focusImgSize={focusSelection?.imgSize}
              statusTextIndex={statusTextIndex}
            />
          ) : null}

          {visible && modalStep === 'result' && diagnosisResult ? (
            <AiScanResultStep
              result={diagnosisResult}
              imageUri={selectedImageUri}
              fadeAnim={resultFadeAnim}
              slideAnim={resultSlideAnim}
              onResultChange={setDiagnosisResult}
              onConfirm={handleConfirm}
              onRetake={() => setModalStep('idle')}
            />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '92%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 12,
  },
  sheetExpanded: {
    height: '94%',
    maxWidth: 640,
  },
});

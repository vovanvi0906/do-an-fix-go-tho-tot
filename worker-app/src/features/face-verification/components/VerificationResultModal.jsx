import { radius, spacing, typography } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme';
import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const VerificationResultModal = ({ visible, result, onClose, onRetry, successLabel = 'Hoàn tất' }) => {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  if (!result) return null;
  const isSuccess = result.verified === true || result.enrolled === true;
  const cosine = Number.isFinite(result.identityScore) ? result.identityScore.toFixed(3) : null;

  return (
    <Modal nativeID="face-result-modal" visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View nativeID="face-result-overlay" style={styles.overlay}>
        <View nativeID="face-result-card" style={styles.card}>
          <View style={[styles.iconCircle, isSuccess ? styles.successBg : styles.failBg]}>
            <Ionicons
              name={isSuccess ? 'checkmark-circle' : 'alert-circle'}
              size={56}
              color={isSuccess ? '#16A34A' : '#DC2626'}
            />
          </View>
          <Text nativeID="face-result-title" accessibilityRole="header" style={styles.title}>
            {result.requested ? 'Đã gửi yêu cầu kiểm tra' : result.enrolled ? 'Đăng ký khuôn mặt đã được lưu' : isSuccess ? 'Xác thực thành công' : 'Chưa xác thực được'}
          </Text>
          {cosine !== null ? <Text style={styles.scoreText}>
            Điểm tương đồng cosine: <Text style={styles.boldScore}>{cosine}</Text>
          </Text> : null}
          <Text nativeID="face-result-message" accessibilityLiveRegion="polite" style={styles.message}>
            {result.message || (isSuccess ? 'Máy chủ đã xác nhận bằng chứng xác thực' : 'Vui lòng chụp lại rõ nét hơn')}
          </Text>
          <View style={styles.btnRow}>
            {isSuccess || result.requested ? (
              <TouchableOpacity nativeID="face-result-close" accessibilityRole="button" style={styles.btnPrimary} onPress={onClose}>
                <Text style={styles.btnPrimaryText}>{result.requested ? 'Đóng' : successLabel}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity nativeID="face-result-retry" accessibilityRole="button" style={styles.btnRetry} onPress={onRetry}>
                <Text style={styles.btnPrimaryText}>{result.retryCapture ? 'Chụp lại' : 'Thử lại'}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (C) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.section,
  },
  card: {
    width: '100%',
    backgroundColor: C.paper,
    borderRadius: radius.card,
    padding: spacing.section,
    alignItems: 'center',
    elevation: 8,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  successBg: { backgroundColor: C.mint },
  failBg: { backgroundColor: C.errorBg },
  title: { fontSize: typography.section.fontSize, fontWeight: '700', color: C.ink, marginBottom: spacing.sm },
  scoreText: { fontSize: typography.body.fontSize, color: C.muted, marginBottom: spacing.xs },
  boldScore: { fontWeight: '700', color: C.info },
  message: { fontSize: typography.caption.fontSize, color: C.muted, textAlign: 'center', marginBottom: spacing.xl },
  btnRow: { width: '100%' },
  btnPrimary: {
    backgroundColor: C.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.control,
    alignItems: 'center',
  },
  btnRetry: {
    backgroundColor: C.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.control,
    alignItems: 'center',
  },
  btnPrimaryText: { color: C.onPrimary, fontSize: typography.body.fontSize, fontWeight: '700' },
});

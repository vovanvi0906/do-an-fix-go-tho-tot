import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import { useAppTheme } from '../../../theme';
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { ScanLine, ArrowRight, RefreshCw } from "lucide-react-native";
import { faceSummary } from "../utils/faceStatus";

export function FaceIdentityCard({
  status,
  profile,
  loading,
  error,
  onOpen,
  onRefresh,
}) {
  const { colors: C } = useAppTheme();
  const s = React.useMemo(() => createStyles(C), [C]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const summary = faceSummary(status, profile, now);
  const valid = summary.valid;
  return (
    <View nativeID="worker-profile-face-card" style={s.card}>
      <View nativeID="worker-profile-face-heading" style={s.heading}>
        <View style={s.icon}>
          <ScanLine size={25} color={C.green} />
        </View>
        <View style={s.grow}>
          <Text nativeID="worker-profile-face-title" style={s.title}>
            Xác thực khuôn mặt
          </Text>
          <Text style={s.subtitle}>Đăng ký một lần · xác thực từng đơn</Text>
        </View>
      </View>
      {loading ? (
        <View
          nativeID="worker-profile-face-skeleton"
          accessibilityLabel="Đang tải FaceID"
        >
          <View style={s.skeleton} />
          <View style={[s.skeleton, { width: "65%" }]} />
        </View>
      ) : (
        <>
          <Text
            nativeID="worker-profile-face-status"
            style={[s.status, valid && s.success]}
          >
            {summary.title}
          </Text>
          <Text style={s.message}>{error || summary.message}</Text>
          {status?.templateVersion && (
            <Text style={s.caption}>Mẫu khuôn mặt đã được lưu an toàn</Text>
          )}
        </>
      )}
      <View nativeID="worker-profile-face-actions" style={s.actions}>
        <TouchableOpacity
          nativeID="worker-profile-face-open"
          accessibilityRole="button"
          disabled={loading}
          onPress={() => (status ? onOpen(summary.mode) : onRefresh())}
          style={[s.button, loading && s.disabled]}
        >
          <Text style={s.buttonText}>{summary.action}</Text>
          <ArrowRight size={17} color={C.onPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          nativeID="worker-profile-face-refresh"
          accessibilityRole="button"
          accessibilityLabel="Tải lại trạng thái FaceID"
          disabled={loading}
          onPress={onRefresh}
          style={s.refresh}
        >
          <RefreshCw size={19} color={C.green} />
        </TouchableOpacity>
      </View>
      <Text style={s.caption}>
        Xác thực trước từng công việc được kiểm tra riêng tại màn đơn hàng.
      </Text>
    </View>
  );
}
const createStyles = (C) => StyleSheet.create({
  card: {
    padding: spacing.xl,
    borderRadius: radius.card,
    backgroundColor: C.paper,
    borderWidth: 1,
    borderColor: C.line,
    gap: spacing.md,
  },
  heading: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  grow: { flex: 1 },
  icon: {
    width: 50,
    height: 50,
    backgroundColor: C.mint,
    borderRadius: radius.card,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: C.ink, fontSize: typography.section.fontSize, fontWeight: "700" },
  subtitle: { color: C.muted, fontSize: typography.caption.fontSize, marginTop: spacing.xs },
  status: { color: C.amber, fontSize: typography.body.fontSize, fontWeight: "600" },
  success: { color: C.green },
  message: { color: C.muted, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  expiry: { color: C.green, fontSize: typography.caption.fontSize },
  caption: { color: C.muted, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
  actions: { flexDirection: "row", gap: spacing.sm },
  button: {
    flex: 1,
    minHeight: componentSize.touch,
    backgroundColor: C.primary,
    borderRadius: radius.control,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  buttonText: { color: C.onPrimary, fontWeight: "700", fontSize: typography.caption.fontSize },
  refresh: {
    padding: spacing.md,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: C.line,
  },
  disabled: { opacity: 0.5 },
  skeleton: {
    height: 18,
    borderRadius: 6,
    backgroundColor: C.line,
    marginVertical: spacing.xs,
  },
});

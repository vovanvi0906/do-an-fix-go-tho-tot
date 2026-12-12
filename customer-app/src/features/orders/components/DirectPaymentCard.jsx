// sizefile-exception: Existing screen structure retained to preserve business handlers; this batch changes presentation tokens only.
import { componentSize, radius, spacing, typography } from '../../../theme/tokens';
import React, { useMemo, useRef, useState } from "react";
import { View, Text, TouchableOpacity, Modal, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../../theme";
import { orderService } from "../../../services/api/orderService";
export function DirectPaymentCard({ order, disabled, onUpdated }) {
  const { colors: C } = useAppTheme();
  const s = useMemo(() => styles(C), [C]);
  const [method, setMethod] = useState("CASH"),
    [confirming, setConfirming] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false);
  if (order.status !== "AWAITING_PAYMENT") return null;
  const gross = Number(order.finalPrice ?? order.estimatedPrice);
  const discount = Math.min(gross, Number(order.voucherDiscount || 0));
  const amount = gross - discount;
  const submit = async () => {
    if (lock.current || disabled) return;
    lock.current = true;
    setPending(true);
    setError("");
    try {
      const response = await orderService.payOrder(order.id, method);
      if (
        response.success !== true ||
        response.order?.id !== order.id ||
        response.order.status !== "COMPLETED"
      )
        throw new Error("Chưa xác nhận được thanh toán. Vui lòng tải lại đơn.");
      setConfirming(false);
      await onUpdated();
    } catch (err) {
      setError(err.message || "Chưa xác nhận được thanh toán.");
      await onUpdated();
    } finally {
      lock.current = false;
      setPending(false);
    }
  };
  return (
    <View style={s.card} nativeID="order-direct-payment-card">
      <View style={s.heading}>
        <Ionicons name="cash-outline" size={24} color={C.primary} />
        <Text style={s.title}>Thanh toán trực tiếp cho thợ</Text>
      </View>
      <Text style={s.amount}>{amount.toLocaleString("vi-VN")} đ</Text>
      {discount > 0 && <Text style={s.description}>Voucher {order.voucherCode}: giảm {discount.toLocaleString('vi-VN')} đ do FixGo tài trợ.</Text>}
      <Text style={s.description}>
        {amount === 0 && discount > 0 ? 'Voucher do FixGo tài trợ chi trả toàn bộ. Xác nhận hoàn tất để ghi nhận thanh toán và bù tiền vào ví thợ.' : 'Bạn thanh toán cho thợ bằng tiền mặt hoặc chuyển khoản vào tài khoản do thợ cung cấp. FixGo không thu số tiền này qua ứng dụng.'}
      </Text>
      {amount > 0 && ["CASH", "BANK_TRANSFER"].map((value) => (
        <TouchableOpacity
          key={value}
          accessibilityRole="radio"
          accessibilityState={{ selected: method === value }}
          disabled={pending}
          onPress={() => setMethod(value)}
          style={[s.choice, method === value && s.selected]}
        >
          <Ionicons
            name={method === value ? "radio-button-on" : "radio-button-off"}
            size={21}
            color={C.primary}
          />
          <Text style={s.text}>
            {value === "CASH"
              ? "Trả tiền mặt cho thợ"
              : "Chuyển khoản riêng cho thợ"}
          </Text>
        </TouchableOpacity>
      ))}
      {error && !confirming ? (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        disabled={pending || disabled}
        onPress={() => {
          setError("");
          setConfirming(true);
        }}
        style={[s.primary, (pending || disabled) && s.disabled]}
      >
        <Text style={s.primaryText}>{amount === 0 && discount > 0 ? 'Xác nhận hoàn tất bằng voucher' : 'Tôi đã thanh toán cho thợ'}</Text>
      </TouchableOpacity>
      <Modal
        visible={confirming}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!lock.current) setConfirming(false);
        }}
      >
        <View style={s.overlay}>
          <View style={s.dialog} accessibilityViewIsModal>
            <Text style={s.title}>{amount === 0 && discount > 0 ? 'Hoàn tất đơn bằng voucher' : 'Xác nhận đã trả tiền'}</Text>
            <Text style={s.description}>
              {amount === 0 && discount > 0 ? 'Voucher đã chi trả toàn bộ giá trị đơn. Xác nhận để hoàn tất và bù tiền vào ví thợ.' : <>Bạn xác nhận đã trả {amount.toLocaleString("vi-VN")} đ{" "}
              {method === "CASH" ? "bằng tiền mặt" : "bằng chuyển khoản"} cho
              thợ? Đơn sẽ hoàn tất và FixGo thu phí từ ví thợ. Thao tác này
              không tự chuyển tiền ngân hàng.</>}
            </Text>
            {error ? (
              <Text accessibilityRole="alert" style={s.error}>
                {error}
              </Text>
            ) : null}
            <TouchableOpacity
              accessibilityRole="button"
              disabled={pending || disabled}
              onPress={submit}
              style={[s.primary, (pending || disabled) && s.disabled]}
            >
              <Text style={s.primaryText}>
                {pending ? "Đang xác nhận…" : amount === 0 && discount > 0 ? 'Xác nhận hoàn tất đơn' : "Xác nhận đã trả đủ tiền"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={pending}
              onPress={() => setConfirming(false)}
              style={s.choice}
            >
              <Text style={s.text}>Quay lại</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
const styles = (C) =>
  StyleSheet.create({
    card: {
      backgroundColor: C.surface,
      borderColor: C.primary,
      borderWidth: 1,
      borderRadius: radius.card,
      padding: spacing.lg,
      gap: spacing.md,
    },
    heading: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
    title: {
      color: C.textDark,
      fontSize: typography.section.fontSize,
      fontWeight: '700',
      flexShrink: 1,
    },
    amount: { color: C.primary, fontSize: typography.display.fontSize, fontWeight: '700' },
    description: { color: C.textSub, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
    text: { color: C.textBody, fontSize: typography.caption.fontSize, fontWeight: "600" },
    choice: {
      minHeight: componentSize.touch,
      padding: spacing.md,
      borderRadius: radius.control,
      borderWidth: 1,
      borderColor: C.border,
      flexDirection: "row",
      gap: spacing.sm,
      alignItems: "center",
      justifyContent: "center",
    },
    selected: { borderColor: C.primary, backgroundColor: C.primaryLight },
    primary: {
      padding: spacing.lg,
      minHeight: componentSize.input,
      borderRadius: radius.control,
      backgroundColor: C.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryText: {
      color: C.onPrimary,
      fontSize: typography.caption.fontSize,
      fontWeight: '700',
      textAlign: "center",
    },
    overlay: {
      flex: 1,
      padding: spacing.section,
      backgroundColor: C.overlay,
      justifyContent: "center",
      alignItems: "center",
    },
    dialog: {
      width: "100%",
      maxWidth: 420,
      padding: spacing.section,
      borderRadius: radius.card,
      backgroundColor: C.surface,
      gap: spacing.lg,
    },
    error: { color: C.amber, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight },
    disabled: { opacity: 0.5 },
  });

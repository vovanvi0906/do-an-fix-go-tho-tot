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
  const amount = Number(order.finalPrice ?? order.estimatedPrice);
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
      <Text style={s.description}>
        Bạn thanh toán cho thợ bằng tiền mặt hoặc chuyển khoản vào tài khoản do
        thợ cung cấp. FixGo không thu số tiền này qua ứng dụng.
      </Text>
      {["CASH", "BANK_TRANSFER"].map((value) => (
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
        <Text style={s.primaryText}>Tôi đã thanh toán cho thợ</Text>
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
            <Text style={s.title}>Xác nhận đã trả tiền</Text>
            <Text style={s.description}>
              Bạn xác nhận đã trả {amount.toLocaleString("vi-VN")} đ{" "}
              {method === "CASH" ? "bằng tiền mặt" : "bằng chuyển khoản"} cho
              thợ? Đơn sẽ hoàn tất và FixGo thu phí từ ví thợ. Thao tác này
              không tự chuyển tiền ngân hàng.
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
                {pending ? "Đang xác nhận…" : "Xác nhận đã trả đủ tiền"}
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
      borderRadius: 18,
      padding: 18,
      gap: 14,
    },
    heading: { flexDirection: "row", gap: 10, alignItems: "center" },
    title: {
      color: C.textDark,
      fontSize: 18,
      fontWeight: "800",
      flexShrink: 1,
    },
    amount: { color: C.primary, fontSize: 30, fontWeight: "800" },
    description: { color: C.textSub, fontSize: 13, lineHeight: 21 },
    text: { color: C.textBody, fontSize: 14, fontWeight: "600" },
    choice: {
      minHeight: 48,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      flexDirection: "row",
      gap: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    selected: { borderColor: C.primary, backgroundColor: C.primaryLight },
    primary: {
      padding: 15,
      minHeight: 52,
      borderRadius: 14,
      backgroundColor: C.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryText: {
      color: C.onPrimary,
      fontSize: 14,
      fontWeight: "800",
      textAlign: "center",
    },
    overlay: {
      flex: 1,
      padding: 24,
      backgroundColor: C.overlay,
      justifyContent: "center",
      alignItems: "center",
    },
    dialog: {
      width: "100%",
      maxWidth: 420,
      padding: 24,
      borderRadius: 24,
      backgroundColor: C.surface,
      gap: 16,
    },
    error: { color: C.amber, fontSize: 13, lineHeight: 20 },
    disabled: { opacity: 0.5 },
  });

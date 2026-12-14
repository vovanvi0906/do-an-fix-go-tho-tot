import React, { useState } from "react";
import { View, Text, TextInput, Pressable, Modal } from "react-native";
import { useAppTheme } from "../../theme";
import { distanceBetween } from "../orders/hooks/travelGeometry";
import { coordinateFrom } from "../../services/api/routingService";
export function ArrivalAction({ order, location, pending, onArrived }) {
  const { colors: C } = useAppTheme();
  const [open, setOpen] = useState(false),
    [reason, setReason] = useState("");
  const destination = coordinateFrom(order.lat, order.lng);
  const fresh =
    location &&
    Date.now() - Number(location.capturedAt) <= 90000 &&
    location.accuracy <= 100;
  const near =
    fresh && destination && distanceBetween(location, destination) <= 200;
  const button = {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: C.brand,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        disabled={pending}
        style={button}
        onPress={() => (near ? onArrived() : setOpen(true))}
      >
        <Text style={{ color: C.onBrand, fontWeight: "700" }}>ĐÃ ĐẾN NƠI</Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!pending) setOpen(false);
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: C.scrim,
            justifyContent: "center",
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: C.surface,
              padding: 20,
              borderRadius: 16,
              gap: 16,
            }}
          >
            <Text style={{ color: C.text, fontSize: 18, fontWeight: "700" }}>
              Xác nhận đã đến khách
            </Text>
            <Text style={{ color: C.textSecondary }}>
              GPS chưa xác nhận bạn ở trong phạm vi 200 m. Nếu GPS lệch hoặc
              khách hẹn đón ở chỗ khác, hãy nhập lý do để lưu cùng tiến trình
              đơn.
            </Text>
            <TextInput
              accessibilityLabel="Lý do xác nhận đến nơi"
              placeholder="Ví dụ: Khách đón tại đầu hẻm vì xe không vào được"
              placeholderTextColor={C.textMuted}
              value={reason}
              onChangeText={setReason}
              maxLength={450}
              multiline
              style={{
                color: C.text,
                borderColor: C.border,
                borderWidth: 1,
                borderRadius: 12,
                padding: 12,
                minHeight: 90,
              }}
              editable={!pending}
            />
            <Pressable
              accessibilityRole="button"
              disabled={pending || reason.trim().length < 10}
              style={[
                button,
                { opacity: pending || reason.trim().length < 10 ? 0.5 : 1 },
              ]}
              onPress={async () => {
                if (await onArrived(`[ARRIVAL_OVERRIDE] ${reason.trim()}`)) {
                  setOpen(false);
                  setReason("");
                }
              }}
            >
              <Text style={{ color: C.onBrand }}>Xác nhận đến nơi</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={pending}
              onPress={() => setOpen(false)}
              style={{ minHeight: 48, justifyContent: "center" }}
            >
              <Text style={{ color: C.brand, textAlign: "center" }}>
                Quay lại cập nhật GPS
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

import React, { useState } from "react";
import { View, Text, Pressable, Linking, StyleSheet } from "react-native";
import { useAppTheme } from "../../theme";
import { spacing, radius, componentSize } from "../../theme/tokens";
import {
  coordinateFrom,
  isValidCoordinate,
} from "../../services/api/routingService";
import { useWorkerRoute } from "../orders/hooks/useWorkerRoute";
import { useTravelSnapshot } from "./useTravelSnapshot";
import WorkerTrackingMapView from "../../components/WorkerTrackingMapView";

export function navigationUrl(destination, mode = "MOTORCYCLE") {
  if (!isValidCoordinate(destination)) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}&travelmode=${mode === "CAR" ? "driving" : "two-wheeler"}&dir_action=navigate`;
}
export function WorkerNavigationPanel({
  order,
  tracker,
  travelMode,
  onTravelMode,
}) {
  const { colors: C } = useAppTheme();
  const [error, setError] = useState("");
  const travelling = ["WORKER_EN_ROUTE", "WORKER_ARRIVING"].includes(
    order.status,
  );
  const mode = travelling ? order.travelMode || "MOTORCYCLE" : travelMode;
  const destination = coordinateFrom(order.lat, order.lng);
  const snapshot = useTravelSnapshot(order.id, travelling);
  const point = tracker.currentLocation;
  const origin = coordinateFrom(
    point?.latitude ?? snapshot.latest?.lat,
    point?.longitude ?? snapshot.latest?.lng,
  );
  const capturedAt = point?.capturedAt || snapshot.latest?.capturedAt;
  const route = useWorkerRoute(
    origin,
    destination,
    travelling,
    order.id,
    mode,
    capturedAt,
  );
  return (
    <View
      style={[s.card, { backgroundColor: C.surface, borderColor: C.border }]}
    >
      <Text style={[s.title, { color: C.text }]}>Đường đến khách hàng</Text>
      <Text style={{ color: C.textSecondary, fontSize: 13 }}>
        {order.addressText}
      </Text>
      {!!order.note && (
        <Text style={{ color: C.textSecondary, fontSize: 12 }}>
          Ghi chú đường vào: {order.note}
        </Text>
      )}
      {!travelling && (
        <View style={s.row}>
          {[
            ["MOTORCYCLE", "Xe máy"],
            ["CAR", "Ô tô"],
          ].map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: mode === value }}
              onPress={() => onTravelMode(value)}
              style={[
                s.button,
                {
                  backgroundColor: mode === value ? C.brandTint : C.disabledBg,
                },
              ]}
            >
              <Text style={{ color: C.brand }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {travelling && (
        <>
          <Text
            accessibilityLiveRegion="polite"
            style={{
              color: tracker.error ? C.warning : C.textSecondary,
              fontSize: 12,
            }}
          >
            {tracker.error ||
              (tracker.isTracking
                ? tracker.background
                  ? "Đang chia sẻ GPS cả khi dùng ứng dụng khác."
                  : "Đang chia sẻ GPS khi mở FixGo."
                : "Chưa bật chia sẻ vị trí với khách.")}
          </Text>
          {!tracker.isTracking && (
            <Pressable
              accessibilityRole="button"
              style={[s.button, { backgroundColor: C.brandTint }]}
              onPress={tracker.startTracking}
            >
              <Text style={{ color: C.brand }}>Bật lại GPS</Text>
            </Pressable>
          )}
          {!tracker.background && tracker.enableBackground && (
            <Pressable
              accessibilityRole="button"
              style={[s.button, { backgroundColor: C.brandTint }]}
              onPress={async () => {
                try {
                  await tracker.enableBackground();
                  setError("");
                } catch (e) {
                  setError(e.message);
                }
              }}
            >
              <Text style={{ color: C.brand }}>
                Cho phép chia sẻ khi mở bản đồ / khóa màn hình
              </Text>
            </Pressable>
          )}
          {!!tracker.error && (
            <Pressable
              accessibilityRole="button"
              style={s.button}
              onPress={() => Linking.openSettings()}
            >
              <Text style={{ color: C.brand }}>Mở cài đặt vị trí</Text>
            </Pressable>
          )}
          <WorkerTrackingMapView
            customerCoord={destination}
            workerCoord={origin}
            history={snapshot.history}
            routeCoordinates={route?.coordinates || []}
            formattedEta={
              !snapshot.stale && !snapshot.offline ? route?.formattedEta : null
            }
            capturedAt={capturedAt}
            stale={snapshot.stale}
            offline={snapshot.offline}
            perspective="worker"
            motorcycle={mode === "MOTORCYCLE"}
            onRetry={route?.retry}
          />
        </>
      )}
      <Pressable
        accessibilityRole="button"
        disabled={!destination}
        style={[
          s.button,
          { backgroundColor: C.brand, opacity: destination ? 1 : 0.5 },
        ]}
        onPress={async () => {
          try {
            await Linking.openURL(navigationUrl(destination, mode));
            setError("");
          } catch {
            setError(
              "Chưa mở được Google Maps. Hãy kiểm tra ứng dụng hoặc trình duyệt.",
            );
          }
        }}
      >
        <Text style={{ color: C.onBrand, fontWeight: "700" }}>
          Mở Google Maps · {mode === "CAR" ? "Ô tô" : "Xe máy"}
        </Text>
      </Pressable>
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: C.danger }}>
          {error}
        </Text>
      )}
      <Text style={{ color: C.textMuted, fontSize: 12 }}>
        Tuyến được đề xuất theo thời gian di chuyển; không cam kết ngắn nhất
        theo km. Kiểm tra biển báo khi đi đường.
      </Text>
    </View>
  );
}
const s = StyleSheet.create({
  card: {
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.card,
    marginBottom: spacing.lg,
  },
  title: { fontSize: 16, fontWeight: "700" },
  row: { flexDirection: "row", gap: spacing.sm },
  button: {
    minHeight: componentSize.touch,
    padding: spacing.md,
    borderRadius: radius.control,
    justifyContent: "center",
    alignItems: "center",
  },
});

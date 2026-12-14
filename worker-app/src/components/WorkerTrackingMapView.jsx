import React, { useMemo, useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { WebView } from 'react-native-webview';
import { useAppTheme } from "../theme";
import { radius, spacing, typography, componentSize } from "../theme/tokens";
import { isValidCoordinate } from '../services/api/routingService';
import { getTrackingMapHtml } from './trackingMapHtml';

export default function WorkerTrackingMapView({
  customerCoord,
  workerCoord,
  routeCoordinates = [],
  formattedEta,
  history = [],
  capturedAt,
  stale = false,
  offline = false,
  perspective = "customer",
  motorcycle = false,
  onRetry,
}) {
  const { colors: C } = useAppTheme();
  const web = useRef(null),
    [ready, setReady] = useState(false),
    [mapError, setMapError] = useState(false),
    [revision, setRevision] = useState(0);
  // Stable document: GPS updates never reload the map or reset the user's zoom.
  const source = useMemo(
    () => ({ html: getTrackingMapHtml(null, null, null, null, "[]") }),
    [],
  );
  const validCustomer = isValidCoordinate(customerCoord),
    validWorker = isValidCoordinate(workerCoord);
  const data = useMemo(() => {
    const segments = [];
    let segment = [],
      previous;
    for (const point of history) {
      if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
      const gap =
        previous && new Date(point.capturedAt) - new Date(previous.capturedAt);
      if (gap > 30000 || gap < 0) {
        if (segment.length >= 2) segments.push(segment);
        segment = [];
      }
      segment.push([point.lat, point.lng]);
      previous = point;
    }
    if (segment.length >= 2) segments.push(segment);
    return {
      customer: validCustomer ? customerCoord : null,
      worker: validWorker ? workerCoord : null,
      route: routeCoordinates.filter(
        (p) =>
          Array.isArray(p) &&
          isValidCoordinate({ latitude: p[0], longitude: p[1] }),
      ),
      trail: segments,
    };
  }, [
    customerCoord?.latitude,
    customerCoord?.longitude,
    workerCoord?.latitude,
    workerCoord?.longitude,
    routeCoordinates,
    history,
  ]);
  useEffect(() => {
    if (ready)
      web.current?.injectJavaScript(
        `window.updateTrackingMap && window.updateTrackingMap(${JSON.stringify(data)});true;`,
      );
  }, [ready, data]);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setMapError(true), 15000);
    return () => clearTimeout(timer);
  }, [ready, revision]);

  const action = (name) =>
    web.current?.injectJavaScript(
      `window.trackingMapAction && window.trackingMapAction('${name}');true;`,
    );
  const status = offline
    ? "Mất kết nối · đang hiển thị vị trí cuối cùng"
    : !validWorker
      ? "Đang chờ vị trí GPS của thợ"
      : stale
        ? "GPS đã cũ · chưa thể cập nhật thời gian đến"
        : formattedEta
          ? `Thời gian dự kiến: ${formattedEta}`
          : motorcycle
            ? "Theo dõi GPS · chưa có thời gian dự kiến cho xe máy"
            : "Chưa tải được tuyến đường";

  if (!validCustomer) return (
      <Text style={{ color: C.textSecondary }}>
        Chưa có tọa độ địa chỉ khách hàng.
      </Text>
    );
  return (
    <View style={[s.card, { backgroundColor: C.surface, borderColor: C.border }]}>
      <Text
        accessibilityLiveRegion="polite"
        style={[s.status, { color: offline || stale ? C.warning : C.text }]}
      >
        {status}
      </Text>
      {!!capturedAt && (
        <Text style={[s.caption, { color: C.textMuted }]}>
          GPS cập nhật lúc {new Date(capturedAt).toLocaleTimeString("vi-VN")}
        </Text>
      )}
      <View style={s.map}>
        <WebView
          key={revision}
          ref={web}
          source={source}
          originWhitelist={['*']}
          style={{ flex: 1 }}
          javaScriptEnabled
          domStorageEnabled
          onMessage={(event) => {
            if (event.nativeEvent.data === "map-ready") {
              setReady(true);
              setMapError(false);
            }
          }}
          onError={() => {
            setReady(false);
            setMapError(true);
          }}
          onHttpError={() => setMapError(true)}
        />
        {mapError && (
          <View style={[s.error, { backgroundColor: C.surface }]}>
            <Text style={{ color: C.danger }}>
              Chưa tải được bản đồ. Kiểm tra kết nối và thử lại.
            </Text>
          </View>
        )}
      </View>
      <View style={s.controls}>
        {[
          ["fit", "Toàn tuyến"],
          [
            "worker",
            perspective === "worker" ? "Vị trí của tôi" : "Vị trí thợ",
          ],
        ].map(([name, label]) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            onPress={() => action(name)}
            style={[s.button, { backgroundColor: C.brandTint }]}
          >
            <Text style={{ color: C.brand, fontWeight: "600", fontSize: 12 }}>
              {label}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            onRetry?.();
            if (mapError || !ready) {
              setReady(false);
              setRevision((value) => value + 1);
            }
          }}
          style={[s.button, { backgroundColor: C.brandTint }]}
        >
          <Text style={{ color: C.brand, fontSize: 12, fontWeight: "600" }}>
            Thử lại
          </Text>
        </Pressable>
      </View>
      <View style={s.legend}>
        {!!routeCoordinates.length && (
          <Text style={[s.caption, { color: C.brand }]}>━ Tuyến dự kiến</Text>
        )}
        <Text style={[s.caption, { color: C.success }]}>
          ┄ Đường đã di chuyển (GPS)
        </Text>
      </View>
      {motorcycle && !routeCoordinates.length && (
        <Text style={[s.caption, { color: C.textMuted }]}>
          Chưa cấu hình tuyến xe máy trong FixGo. Thợ dùng Google Maps để dẫn
          đường.
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  status: {
    fontSize: typography.label.fontSize,
    lineHeight: typography.label.lineHeight,
    fontWeight: "700",
  },
  caption: { fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  map: { height: 300, borderRadius: radius.control, overflow: "hidden" },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  button: {
    minHeight: componentSize.touch,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.control,
  },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  error: {
    ...StyleSheet.absoluteFillObject,
    padding: spacing.md,
    justifyContent: "center",
  },
});


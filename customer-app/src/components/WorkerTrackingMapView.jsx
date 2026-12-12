import { radius, spacing, typography } from '../theme/tokens';
import { useAppTheme } from '../theme';
/**
 * @file WorkerTrackingMapView.jsx
 * @description Component hien thi ban do Leaflet truc tiep tren WebView cho khach hang.
 */

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { isValidCoordinate } from '../services/api/routingService';
import { getTrackingMapHtml } from './trackingMapHtml';

export default function WorkerTrackingMapView({
  customerCoord,
  workerCoord,
  routeCoordinates = [],
  formattedEta,
}) {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const validCustomer = isValidCoordinate(customerCoord);
  const validWorker = isValidCoordinate(workerCoord);
  const custLat = validCustomer ? customerCoord.latitude : null;
  const custLng = validCustomer ? customerCoord.longitude : null;
  const workLat = validWorker ? workerCoord.latitude : null;
  const workLng = validWorker ? workerCoord.longitude : null;
  const polylineJson = useMemo(() => JSON.stringify(routeCoordinates.length >= 2 ? routeCoordinates : []), [routeCoordinates]);

  const mapHtml = useMemo(
    () => getTrackingMapHtml(custLat, custLng, workLat, workLng, polylineJson),
    [custLat, custLng, workLat, workLng, polylineJson]
  );

  if (!validCustomer) return <View style={styles.container}><Text style={styles.etaText}>Chưa có tọa độ địa chỉ khách hàng.</Text></View>;
  return (
    <View style={styles.container}>
      <WebView
        originWhitelist={['*']}
        source={{ html: mapHtml }}
        style={styles.map}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        scrollEnabled={false}
      />
      <View style={styles.floatingEtaBadge}>
        <Ionicons name="bicycle" size={16} color={C.primary} />
        <Text style={styles.etaText}>{!validWorker ? 'Đang chờ vị trí GPS của thợ' : formattedEta ? `Thợ đang đến: ${formattedEta}` : 'Chưa tải được tuyến đường · Đang thử lại'}</Text>
      </View>
    </View>
  );
}

const createStyles = C => StyleSheet.create({
  container: {
    height: 220,
    borderRadius: radius.card,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: C.border,
    borderWidth: 1,
    borderColor: C.border,
    marginVertical: spacing.md,
  },
  map: { flex: 1 },
  floatingEtaBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: C.surface,
    borderRadius: radius.control,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  etaText: { fontSize: typography.caption.fontSize, fontWeight: '700', color: C.textDark },
});


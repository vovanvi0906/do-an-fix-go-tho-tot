import { radius, spacing, typography } from '../theme/tokens';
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
        <Ionicons name="bicycle" size={16} color="#0284C7" />
        <Text style={styles.etaText}>{!validWorker ? 'Đang chờ vị trí GPS của thợ' : formattedEta ? `Thợ đang đến: ${formattedEta}` : 'Chưa tải được tuyến đường · Đang thử lại'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 220,
    borderRadius: radius.card,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginVertical: spacing.md,
  },
  map: { flex: 1 },
  floatingEtaBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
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
  etaText: { fontSize: typography.caption.fontSize, fontWeight: '700', color: '#0F172A' },
});


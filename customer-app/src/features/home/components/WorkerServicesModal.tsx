import { radius, spacing, typography } from '../../../theme/tokens';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { catalogService } from '../../../services/api/catalogService';
import { useCatalogRealtime } from '../../services/hooks/useCatalogRealtime';
import type { WorkerItem } from '../types/home.types';

interface WorkerServiceItem {
  id: string;
  name: string;
  basePrice?: number | string | null;
  unit?: string;
}

interface WorkerServicesModalProps {
  visible: boolean;
  worker: WorkerItem | null;
  onClose: () => void;
  onSelectService: (worker: WorkerItem, service: WorkerServiceItem) => void;
}

export default function WorkerServicesModal({
  visible,
  worker,
  onClose,
  onSelectService,
}: WorkerServicesModalProps) {
  const [services, setServices] = useState<WorkerServiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const loadServices = useCallback(async (quiet = false) => {
    if (!visible || !worker) return;
    if (!quiet) setLoading(true);
    try {
      const res = await catalogService.getServicesPage(
        undefined,
        undefined,
        { page: 1, search: worker.specialty || '' },
      );
      const items = Array.isArray(res?.items) ? res.items : [];
      if (mountedRef.current) setServices(items.slice(0, 10));
    } catch {
      if (!quiet && mountedRef.current) setServices([]);
    } finally {
      if (!quiet && mountedRef.current) setLoading(false);
    }
  }, [visible, worker]);

  useEffect(() => {
    void loadServices(false);
  }, [loadServices]);

  useCatalogRealtime(() => {
    void loadServices(true);
  }, Boolean(visible && worker));

  if (!worker) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{worker.fullName}</Text>
              <Text style={styles.meta}>
                {worker.specialty} · ⭐ {worker.rating.toFixed(1)} · ~{worker.distanceKm} km
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#475569" />
            </Pressable>
          </View>

          <Text style={styles.sectionTitle}>Chọn dịch vụ thợ thực hiện</Text>

          {loading ? (
            <ActivityIndicator size="small" color="#0284C7" style={{ marginVertical: spacing.section }} />
          ) : (
            <FlatList
              data={services}
              keyExtractor={(item) => item.id}
              style={{ maxHeight: 320 }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>Chưa có dịch vụ phù hợp. Vui lòng chọn từ danh mục.</Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  style={styles.serviceRow}
                  onPress={() => onSelectService(worker, item)}
                >
                  <Text style={styles.serviceName}>{item.name}</Text>
                  <Text style={styles.servicePrice}>
                    {item.basePrice != null ? `${Number(item.basePrice).toLocaleString('vi-VN')}đ` : 'Báo giá'}
                  </Text>
                </Pressable>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing.lg, paddingBottom: spacing.section },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md, gap: spacing.sm },
  name: { fontSize: typography.body.fontSize, fontWeight: '700', color: '#0F172A' },
  meta: { fontSize: typography.caption.fontSize, color: '#64748B', marginTop: spacing.none },
  closeBtn: { padding: spacing.xs, borderRadius: radius.card, backgroundColor: '#F1F5F9' },
  sectionTitle: { fontSize: typography.caption.fontSize, fontWeight: '600', color: '#334155', marginBottom: spacing.sm },
  serviceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  serviceName: { fontSize: typography.caption.fontSize, color: '#0F172A', flex: 1, paddingRight: spacing.sm },
  servicePrice: { fontSize: typography.caption.fontSize, fontWeight: '600', color: '#0284C7' },
  emptyText: { fontSize: typography.caption.fontSize, color: '#64748B', textAlign: 'center', paddingVertical: spacing.xl },
});

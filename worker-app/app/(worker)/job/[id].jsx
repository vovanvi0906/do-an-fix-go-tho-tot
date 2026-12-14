import { WorkerNavigationPanel } from "../../../src/features/travel/WorkerNavigationPanel";
import { CustomerLocationLink } from '../../../src/features/orders/components/CustomerLocationLink';
import { ArrivalAction } from "../../../src/features/travel/ArrivalAction";
import { CancelOrderAction } from '../../../src/features/orders/components/CancelOrderAction';
import { getOrderStatusDisplay } from '../../../src/utils/orderStatusDisplay';
import { componentSize, radius, spacing, typography,
} from '../../../src/theme/tokens';
// sizefile-exception: Legacy worker job detail; cancellation is extracted into CancelOrderAction.
import { WorkTimerSection } from '../../../src/features/orders/components/WorkTimerSection';
import { useAppTheme } from '../../../src/theme';
import { deleteCaptureFile } from '../../../src/features/face-verification/utils/captureFiles';
import { faceErrorMessage } from '../../../src/features/face-verification/utils/faceErrors';
import { jobReadiness } from '../../../src/features/orders/jobReadiness';
import { ArrivedStepSection, formatProofRemaining,
} from '../../../src/features/orders/components/ArrivedStepSection';
import { socketService } from '../../../src/services/socket/socketService';
import { orderService } from '../../../src/services/api/orderService';
import { apiClient } from '../../../src/services/api/apiClient';
import React, { useState, useCallback, useRef, useEffect, useMemo,
} from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image} from 'react-native';
import { AppAlert as Alert } from '../../../src/components/feedback/appAlert';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOrderRecovery } from '../../../src/features/orders/hooks/useOrderRecovery';
import { useAuth } from '../../../src/features/auth';
import { useWorkerLocationTracker } from '../../../src/hooks/useWorkerLocationTracker';
import { suggestCategoryForOrder } from '../../../src/features/support';

const statusLabel = (status) => getOrderStatusDisplay(status).label;

export default function WorkerJobDetailScreen() {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const router = useRouter();
  const { user } = useAuth();

  const [travelMode, setTravelMode] = useState("MOTORCYCLE");

  const [showHistory, setShowHistory] = useState(false);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState('');
  const scope = `${user?.id}:${id}`;
  const owner = useRef(scope); owner.current = scope;
  const draft = useMemo(() => ({ uri: null, url: null, error: '' }), [scope]);
  const cancellationDraft = useMemo(() => ({ reason: '', open: false, error: '' }), [scope],
  );
  const mutationLock = useRef(null);
  useEffect(() => {
    setPending(false); setActionError(''); mutationLock.current = null;
    return () => { void deleteCaptureFile(draft.uri); draft.uri = null; draft.url = null; };
  }, [draft]);
  const tracker = useWorkerLocationTracker(id, user?.id);
  const { isTracking, startTracking, stopTracking } = tracker;
  const load = useCallback(async () => {
    if (typeof id !== 'string' || !id) throw new Error('Thiếu mã đơn hàng');
    const order = await orderService.getOrderById(id);
    if (order.status !== 'ARRIVED') return { order, face: null, faceError: '' };
    try {
      const response = await apiClient.get('/workers/me/face/status', { params: { orderId: id },
      });
      return { order, face: response.data || response, faceError: '' };
    } catch (_) { return { order, face: null, faceError: 'Chưa tải được FaceID. Tải lại trạng thái trước khi tiếp tục.',
      }; }
  }, [id]);
  const { data, loading, error: loadError, reload,
  } = useOrderRecovery(load, `${user?.id}:${id}`);
  const order = data?.order;
  const jobStatus = order?.status;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!['ARRIVED', 'IN_PROGRESS'].includes(jobStatus)) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [jobStatus]);
  const { proofValid: isFaceChecked, hasBefore, step,
  } = jobReadiness(order, data?.face, now);
  useEffect(() => {
    if (order && (jobStatus !== 'ARRIVED' || hasBefore)) {
      const previous = draft.uri; draft.uri = null; draft.url = null; draft.error = '';
      void deleteCaptureFile(previous);
    }
  }, [order, jobStatus, hasBefore, draft]);
  useFocusEffect(useCallback(() => {
    if (!id) return;
    // useOrderRecovery already refetches on focus; this effect only owns room membership.
    socketService.joinOrderRoom(id);
    return () => socketService.leaveOrderRoom(id);
  }, [id]),
  );
  const rejectBefore = useCallback(
    (message) => {
    setActionError(message); void reload();
  }, [reload],
  );

  const changeStage = async (status, extra = {}) => {
    if (mutationLock.current || loading || loadError || !order) return false;
    if (status === 'IN_PROGRESS' && (!isFaceChecked || !hasBefore)) return false;
    const operation = {}; mutationLock.current = operation; setPending(true); setActionError('');
    try {
      const response = await apiClient.patch(`/orders/${encodeURIComponent(id)}/status`, { status, ...extra },
      );
      if (owner.current !== scope) return false;
      if (response.success !== true || response.order?.id !== id || response.order.status !== status)
        throw new Error('Máy chủ chưa xác nhận trạng thái công việc. Tải lại trạng thái đơn.',
        );
      await reload();
      return owner.current === scope;
    } catch (error) {
      if (owner.current !== scope) return false;
      const message = faceErrorMessage(error, error.message || 'Chưa cập nhật được trạng thái.',
      );
      setActionError(message); Alert.alert('Chưa cập nhật trạng thái', message); await reload(); return false;
    } finally {
      if (mutationLock.current === operation) { mutationLock.current = null; setPending(false); }
    }
  };

  const cancelJob = async (reason, fee) => {
    if (mutationLock.current || loading || loadError || !order) throw new Error('Vui lòng chờ thao tác hiện tại hoàn tất.');
    const operation = {}; mutationLock.current = operation; setPending(true); setActionError('');
    try { return await orderService.cancelOrder(id, reason, fee); }
    finally { if (mutationLock.current === operation) { mutationLock.current = null; setPending(false); } }
  };
  useEffect(() => {
    if (jobStatus === 'CANCELLED') stopTracking();
  }, [jobStatus, stopTracking]);

  const imageUrl = order?.images?.find((image) => image.type === 'ISSUE')?.url;
  const confidence = order?.aiConfidence;
  const handleStartMoving = async () => {
    if (await changeStage('WORKER_EN_ROUTE', { travelMode })) await startTracking();
  };
  const handleArrived = async (note) => {
    const done = await changeStage('ARRIVED', note ? { note } : {});
    if (done) await stopTracking();
    return done;
  };

  if (loading) return (
      <View nativeID="worker-job-loading">
        <Text style={{ color: C.ink }}>Đang tải đơn hàng…</Text>
      </View>
    );
  if (loadError) return (
      <TouchableOpacity nativeID="worker-job-retry" onPress={reload}>
        <Text style={{ color: C.ink }}>{loadError} — Thử lại</Text>
      </TouchableOpacity>
    );
  if (!order) return (
      <TouchableOpacity nativeID="worker-job-empty-retry" onPress={reload}>
        <Text style={{ color: C.ink }}>Không tìm thấy đơn hàng — Thử lại</Text>
      </TouchableOpacity>
    );

  return (
    <ScrollView nativeID="worker-job-container" style={styles.container} contentContainerStyle={styles.content}>
      {pending ? <Text style={{ color: C.ink }}>Đang cập nhật…</Text> : null}
      {actionError ? (
        <Text accessibilityRole="alert" style={{ color: C.ink }}>
          {actionError}
        </Text>
      ) : null}
      <View style={styles.headerBox}>
        <Text style={styles.orderBadge}>
          MÃ ĐƠN #
          {String(id || '').slice(0, 8).toUpperCase()}
        </Text>
        <Text style={styles.title}>
          {order?.service?.name || order?.category?.name || 'Đang tải đơn hàng…'}
        </Text>
        <Text style={styles.price}>
          {order ? `${Number(order.finalPrice ?? order.estimatedPrice).toLocaleString('vi-VN')} đ` : '—'}
        </Text>
        {Number(order.voucherDiscount || 0) > 0 && (
          <View style={{ gap: 4, marginTop: 8 }}>
            <Text style={{ color: C.ink }}>
              Khách thanh toán:{" "}
              {Math.max(0, Number(order.finalPrice ?? order.estimatedPrice) - Number(order.voucherDiscount),
              ).toLocaleString('vi-VN')}{" "}
              đ
            </Text>
            <Text style={{ color: C.ink }}>
              FixGo bù voucher {order.voucherCode}:{" "}
              {Math.min(Number(order.finalPrice ?? order.estimatedPrice), Number(order.voucherDiscount),
              ).toLocaleString('vi-VN')}{" "}
              đ vào ví khi khách xác nhận thanh toán.
            </Text>
          </View>
        )}
      </View>

      {["MATCHED", "ASSIGNED", "WORKER_EN_ROUTE", "WORKER_ARRIVING"].includes(
        jobStatus,
      ) && (
        <WorkerNavigationPanel
          order={order}
          tracker={tracker}
          travelMode={travelMode}
          onTravelMode={setTravelMode}
        />
      )}

      {['IN_PROGRESS', 'AWAITING_ACCEPTANCE', 'AWAITING_CONFIRMATION', 'AWAITING_PAYMENT', 'COMPLETED', 'PAID',
      ].includes(jobStatus) ? (
        <WorkTimerSection key={scope} order={order} now={now} pending={pending} reload={reload} onFinish={() => changeStage('AWAITING_ACCEPTANCE')} onGoHome={() => router.replace('/(worker)/(tabs)')} />
      ) : null}

      {jobStatus === 'ARRIVED' ? (
        <ArrivedStepSection id={id} userId={user?.id} pending={pending} isFaceChecked={isFaceChecked}
          hasBefore={hasBefore} step={step} face={data?.face} faceError={data?.faceError} now={now}
          draft={draft} reload={reload} rejectBefore={rejectBefore}
          onOpenFace={() => router.push({ pathname: '/(worker)/verification/face', params: { orderId: id, mode: 'order' },
            })}
          onStartWork={() => changeStage('IN_PROGRESS')} />
      ) : null}

      {imageUrl && !['AWAITING_ACCEPTANCE', 'AWAITING_CONFIRMATION', 'AWAITING_PAYMENT', 'COMPLETED', 'PAID',
      ].includes(jobStatus) ? (
        <View style={styles.aiCard}>
          <View style={styles.aiBadge}>
            <Ionicons name="sparkles" size={14} color={C.info} />
            <Text style={styles.aiBadgeText}>
              Ảnh khách gửi · AI nhận diện:{" "}
              {confidence ? `${Math.round(Number(confidence) * 100)}%` : 'Chưa xác định'}
            </Text>
          </View>
          <Image source={{ uri: imageUrl }} style={styles.incidentImg} />
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.row}>
          <Ionicons name="location" size={18} color={C.info} />
          <Text style={styles.label}>Địa chỉ:</Text>
          <Text style={styles.val}>{order?.addressText || '—'}</Text>
        </View>
        <CustomerLocationLink key={order.id} lat={order.lat} lng={order.lng} />
        <View style={styles.row}>
          <Ionicons name="person" size={18} color={C.info} />
          <Text style={styles.label}>Khách hàng:</Text>
          <Text style={styles.val}>{order?.customer?.name || '—'}</Text>
        </View>
        {jobStatus === 'ARRIVED' ? (
          <>
            <View style={styles.row}>
              <Ionicons name="scan-circle" size={18} color={isFaceChecked ? C.green : C.amber} />
              <Text style={styles.label}>Face ID:</Text>
              <Text style={[styles.val, { color: isFaceChecked ? C.green : C.amber },
                ]}>
                {isFaceChecked ? `Bằng chứng riêng cho đơn còn hiệu lực (${formatProofRemaining(data?.face?.orderProof?.expiresAt, now) || '5:00'})` : jobStatus === 'IN_PROGRESS' ? 'Bằng chứng được kiểm và tiêu thụ khi bắt đầu' : 'Cần xác thực riêng cho đơn khi đã đến nơi (hiệu lực 5 phút)'}
              </Text>
            </View>
            <View style={styles.row}>
              <Ionicons name="radio" size={18} color={isTracking ? C.green : C.muted} />
              <Text style={styles.label}>Định vị GPS:</Text>
              <Text style={[styles.val, { color: isTracking ? C.green : C.muted }]}>
                {isTracking ? 'Đang phát sóng tọa độ (3 giây/lần)' : 'Đang tạm dừng'}
              </Text>
            </View>
          </>
        ) : null}
      </View>

      <View nativeID="worker-job-timeline" style={styles.card}>
        <Text style={{ color: C.ink }}>
          Trạng thái: {statusLabel(jobStatus)}
        </Text>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: showHistory }} onPress={() => setShowHistory((value) => !value)} style={styles.row}>
          <Text nativeID="worker-job-timeline-title" style={{ flex: 1, color: C.ink, fontWeight: '700' }}>
            Tiến trình đơn hàng
          </Text>
          <Ionicons name={showHistory ? 'chevron-up' : 'chevron-down'} size={18} color={C.muted} />
        </TouchableOpacity>
        {showHistory ? (
          order.statusHistory?.length ? (
            order.statusHistory.map((item) => (
          <Text nativeID={`worker-job-history-${item.id}`} key={item.id} style={{ color: C.ink }}>
                {statusLabel(item.status)} ·{" "}
                {new Date(item.createdAt).toLocaleString('vi-VN')}
              </Text>
        ))
          ) : (
            <Text style={{ color: C.ink }}>Chưa có lịch sử trạng thái.</Text>
          )
        ) : null}
        {['AWAITING_ACCEPTANCE', 'AWAITING_CONFIRMATION'].includes(jobStatus,
        ) ? (
          <Text style={{ color: C.ink }}>Đang chờ khách nghiệm thu.</Text>
        ) : null}
        {jobStatus === 'AWAITING_PAYMENT' ? (
          <Text style={{ color: C.ink }}>Đang chờ thanh toán.</Text>
        ) : null}
        {['COMPLETED', 'PAID'].includes(jobStatus) ? (
          <Text style={{ color: C.green }}>Đơn hàng đã hoàn tất.</Text>
        ) : null}
        {jobStatus === 'DISPUTED' ? (
          <Text style={{ color: C.ink }}>Đơn đang được xử lý tranh chấp.</Text>
        ) : null}
      </View>
      <View style={styles.actionContainer}>
        {['ASSIGNED', 'MATCHED'].includes(jobStatus) && (
          <TouchableOpacity style={styles.btnPrimary} disabled={pending} onPress={handleStartMoving} activeOpacity={0.8}>
            <Ionicons name="navigate" size={18} color={C.onPrimary} style={{ marginRight: spacing.xs }} />
            <Text style={styles.btnText}>BẮT ĐẦU DI CHUYỂN ĐẾN KHÁCH</Text>
          </TouchableOpacity>
        )}

        {['WORKER_ARRIVING', 'WORKER_EN_ROUTE'].includes(jobStatus) && (
          <ArrivalAction
            order={order}
            location={tracker.currentLocation}
            pending={pending}
            onArrived={handleArrived}
          />
        )}

        {jobStatus === 'CANCELLED' && order.cancellationReason ? (
          <Text style={{ color: C.ink }}>
            Lý do hủy: {order.cancellationReason}
          </Text>
        ) : null}
        <CancelOrderAction key={scope} order={order} disabled={pending} draft={cancellationDraft}
          onCancel={cancelJob} onRefresh={reload} onCancelled={stopTracking} onError={setActionError} />

        <TouchableOpacity nativeID="worker-job-support-button" accessibilityRole="button" disabled={pending}
          onPress={() => router.push({ pathname: '/(worker)/support/new', params: { orderId: id, category: suggestCategoryForOrder(jobStatus), source: 'job-detail',
              },
            })}
          style={{ minHeight: componentSize.touch, borderRadius: radius.control, borderWidth: 1, borderColor: C.line, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xs,
          }}>
          <Ionicons name="help-buoy-outline" size={18} color={C.green} />
          <Text style={{ color: C.green, fontWeight: '700' }}>
            Cần hỗ trợ về đơn này
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const createStyles = (C) => StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  headerBox: { backgroundColor: C.paper, borderRadius: radius.card, padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: C.line,
    },
  orderBadge: { fontSize: typography.caption.fontSize, fontWeight: '700', color: C.info, marginBottom: spacing.xs,
    },
  title: { fontSize: typography.section.fontSize, fontWeight: '700', color: C.ink, marginBottom: spacing.xs,
    },
  price: { fontSize: typography.body.fontSize, fontWeight: '700', color: C.green,
    },
  aiCard: { backgroundColor: C.infoBg, borderRadius: radius.card, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: C.line,
    },
  aiBadge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm,
    },
  aiBadgeText: { flex: 1, fontSize: typography.caption.fontSize, fontWeight: '700', color: C.info,
    },
  incidentImg: { width: '100%', height: 160, borderRadius: radius.control, backgroundColor: '#E2E8F0',
    },
  card: { backgroundColor: C.paper, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: C.line, marginBottom: spacing.lg,
    },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { fontSize: typography.caption.fontSize, color: C.muted, width: 90 },
  val: { flex: 1, fontSize: typography.caption.fontSize, fontWeight: '600', color: C.ink,
    },
  actionContainer: { gap: spacing.sm },
  btnFace: { height: 50, borderRadius: radius.control, backgroundColor: C.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    },
  btnPrimary: { height: 50, borderRadius: radius.control, backgroundColor: C.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    },
  btnSuccess: { height: 50, borderRadius: radius.control, backgroundColor: C.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    },
  btnCamera: { height: 50, borderRadius: radius.control, backgroundColor: C.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    },
  btnText: { color: C.onPrimary, fontSize: typography.caption.fontSize, fontWeight: '700',
    },
});

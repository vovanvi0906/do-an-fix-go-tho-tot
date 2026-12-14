import { useTravelSnapshot } from "../../../src/features/travel/useTravelSnapshot";
import { CancelOrderAction } from '../../../src/features/orders/components/CancelOrderAction';
import { OrderStatusBadge } from '../../../src/features/orders/components/OrderStatusBadge';
import { formatCurrency } from '../../../src/utils/formatCurrency';
// sizefile-exception: Legacy order detail screen; cancellation is extracted into CancelOrderAction.
import { componentSize, radius, spacing, typography,
} from '../../../src/theme/tokens';
import { DirectPaymentCard } from '../../../src/features/orders/components/DirectPaymentCard';
import { useAppTheme } from '../../../src/theme';
import { OrderFeedbackCard } from '../../../src/features/orders/components/OrderFeedbackCard';
import { OrderReviewCard } from '../../../src/features/orders/components/OrderReviewCard';
// File vượt giới hạn dòng do chứa UI component màn hình theo dõi chi tiết và StyleSheet lớn được kế thừa từ thiết kế gốc của dự án.
/**
 * @file [id].jsx
 * @description Màn hình Chi tiết & Theo dõi Đơn hàng của Khách hàng FixGo.
 * CUS-04: Luôn xác minh quyền và đồng bộ snapshot mới từ GET /orders/:id.
 * Cache theo userId, không dùng params làm nguồn xác thực, xử lý 401, 403, 404, 500, offline.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { orderService } from '../../../src/services/api/orderService';
import { socketService } from '../../../src/services/socket/socketService';
import { coordinateFrom } from '../../../src/services/api/routingService';
import { useWorkerRoute } from '../../../src/features/orders/hooks/useWorkerRoute';
import { OrderAcceptanceCard } from '../../../src/features/orders/components/OrderAcceptanceCard';
import WorkerTrackingMapView from '../../../src/components/WorkerTrackingMapView';
import { useOrderDetailSync } from '../../../src/features/orders/hooks/useOrderDetailSync';

export default function UserOrderDetailScreen() {
  const { colors: C } = useAppTheme();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const params = useLocalSearchParams();
  const router = useRouter();
  const id = params?.id;

  const { order, loading, refreshing, error, isOffline, refetch } = useOrderDetailSync(id);

  const tracking = ['WORKER_EN_ROUTE', 'WORKER_ARRIVING'].includes(order?.status,
  );
  const travel = useTravelSnapshot(id, tracking);
  const customerCoord = coordinateFrom(order?.lat, order?.lng);
  // Only an order-scoped GPS sample may stand for this worker's journey.
  const workerCoord = coordinateFrom(travel.latest?.lat, travel.latest?.lng);
  const routeInfo = useWorkerRoute(workerCoord, customerCoord, tracking, id,
    order?.travelMode || "MOTORCYCLE",
    travel.latest?.capturedAt,
  );

  if (loading && !order) {
    return (
      <View nativeID="order-detail-loading-container" style={styles.centerContainer}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={styles.loadingText}>Đang tải chi tiết đơn hàng...</Text>
      </View>
    );
  }

  if (error && !order) {
    const isForbidden = error.status === 403;
    const isNotFound = error.status === 404;
    const isAuth = error.status === 401;
    const isOfflineErr = error.type === 'OFFLINE';

    return (
      <SafeAreaView nativeID="order-detail-error-container" style={styles.centerContainer} edges={['top']}>
        <View style={styles.errorCard}>
          <View style={[styles.errorIconCircle, (isForbidden || isNotFound) && { backgroundColor: C.dangerLight },
            ]}>
            <Ionicons
              name={isForbidden ? 'shield-outline' : isNotFound ? 'alert-circle-outline' : isAuth ? 'log-in-outline' : isOfflineErr ? 'cloud-offline-outline' : 'warning-outline'}
              size={36}
              color={isForbidden || isNotFound ? C.danger : C.primary}
            />
          </View>
          <Text style={styles.errorTitle}>
            {isForbidden ? 'Không có quyền truy cập' : isNotFound ? 'Không tìm thấy đơn hàng' : isAuth ? 'Phiên đăng nhập hết hạn' : isOfflineErr ? 'Mất kết nối mạng' : 'Có lỗi xảy ra'}
          </Text>
          <Text style={styles.errorSub}>
            {error.message || 'Không thể tải thông tin đơn hàng.'}
          </Text>
          <View style={styles.errorBtnRow}>
            {isAuth ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/(auth)/login')}>
                <Text style={styles.primaryBtnText}>Đăng nhập lại</Text>
              </TouchableOpacity>
            ) : (
              <>
                {!isForbidden && !isNotFound && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => refetch()}>
                    <Text style={styles.primaryBtnText}>Thử lại</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.back()}>
                  <Text style={styles.secondaryBtnText}>Quay lại</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <View nativeID="order-detail-empty-container" style={styles.centerContainer}>
        <Text style={styles.loadingText}>Không có dữ liệu đơn hàng.</Text>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.back()}>
          <Text style={styles.secondaryBtnText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const status = String(order?.status || '').toUpperCase();
  const isAwaitingConfirm = status === 'AWAITING_CONFIRM' || status === 'PENDING_ADMIN';
  const isCancelled = status === 'CANCELLED' || status === 'EXPIRED' || status === 'REJECTED';
  const isMatched = status === 'MATCHED' || status === 'ASSIGNED';
  const isEnRoute = status === 'WORKER_EN_ROUTE' || status === 'WORKER_ARRIVING';
  const isArrived = status === 'ARRIVED';
  const isInProgress = status === 'IN_PROGRESS';
  const isAwaitingAcceptance = status === 'AWAITING_ACCEPTANCE' || status === 'AWAITING_CONFIRMATION';
  const isAwaitingPayment = status === 'AWAITING_PAYMENT';
  const isCompleted = status === 'COMPLETED' || status === 'PAID';
  const isDisputed = status === 'DISPUTED';












  return (
    <SafeAreaView nativeID="order-detail-screen-container" style={styles.container} edges={['top']}>
      {/* ── Header Đơn hàng ────────────────────────────────────────── */}
      <View nativeID="order-detail-header" style={styles.header}>
        <TouchableOpacity
          nativeID="btn-back-order-detail"
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={C.textDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chi Tiết Đơn Hàng</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        nativeID="order-detail-scroll-container"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => refetch(true)} />}
      >
        {isOffline && (
          <View nativeID="order-detail-offline-banner" style={styles.offlineBanner}>
            <Ionicons name="cloud-offline" size={18} color={C.amber} />
            <Text style={styles.offlineBannerText}>
              Đang ngoại tuyến — hiển thị dữ liệu lưu tạm thời trên máy.
            </Text>
            <TouchableOpacity onPress={() => refetch()} style={styles.offlineRetryBtn}>
              <Text style={styles.offlineRetryText}>Thử lại</Text>
            </TouchableOpacity>
          </View>
        )}

        {isCompleted && (
          <View nativeID="order-completed-home-card" style={styles.card}>
            <View style={styles.completedHeading}>
              <Ionicons name="checkmark-circle" size={24} color={C.success} />
              <Text style={styles.completedTitle}>Đơn hàng đã hoàn tất</Text>
            </View>
            <TouchableOpacity nativeID="customer-order-go-home" accessibilityRole="button"
            onPress={() => router.replace('/(user)/(tabs)')} style={styles.homeButton} activeOpacity={0.7}>
              <Ionicons name="home-outline" size={20} color={C.onPrimary} />
              <Text style={styles.homeButtonText}>Về trang chủ</Text>
            </TouchableOpacity>
          </View>
        )}

        {isAwaitingAcceptance ? (
          <OrderAcceptanceCard key={`acceptance:${order.id}`} order={order} disabled={isOffline || refreshing || !!error} onUpdated={refetch} />
        ) : null}
        {isAwaitingPayment ? (
          <>
            <View style={styles.awaitingBanner}>
              <Text style={styles.awaitingTitle}>
                Đã nghiệm thu · Chờ thanh toán
              </Text>
            </View>
            <DirectPaymentCard key={`payment:${order.id}`} order={order} disabled={isOffline || refreshing || !!error} onUpdated={refetch} />
          </>
        ) : null}

        {/* ── 1. BANNER TRẠNG THÁI: CHỜ ADMIN DUYỆT ──────────────────── */}
        {isAwaitingConfirm && (
          <View nativeID="order-detail-awaiting-banner" style={styles.awaitingBanner}>
            <View style={styles.bannerIconCircle}>
              <Ionicons name="time" size={24} color={C.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.awaitingTitleRow}>
                <Text style={styles.awaitingTitle}>Đơn đang chờ duyệt</Text>
                <View style={styles.countdownBadge}>
                  <Text style={styles.countdownText}>Đang xử lý</Text>
                </View>
              </View>
              <Text style={styles.awaitingSub}>
                Admin đang xem xét yêu cầu dịch vụ để phân công thợ có tay nghề
                phù hợp nhất quanh khu vực của bạn.
              </Text>
            </View>
          </View>
        )}

        {/* ── BANNER NẾU ĐƠN ĐÃ HỦY / HẾT HẠN ───────────────────────── */}
        {isCancelled && (
          <View nativeID="order-detail-cancelled-banner" style={styles.cancelledBanner}>
            <View style={[styles.bannerIconCircle, { backgroundColor: C.dangerLight },
              ]}>
              <Ionicons name="close-circle" size={24} color={C.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cancelledTitle}>Đơn hàng đã kết thúc</Text>
              <Text style={styles.cancelledSub}>
                {order?.statusReason || 'Đơn hàng đã kết thúc. Bạn có thể đặt lại dịch vụ khi cần.'}
              </Text>
            </View>
          </View>
        )}

        {/* ── 2. THẺ THÔNG TIN ĐƠN HÀNG ────────────────────────────── */}
        <View nativeID="order-detail-info-card" style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.orderCodeBadge}>
              {order?.orderCode || `#${String(order?.id || '').slice(0, 10).toUpperCase()}`}
            </Text>
            <OrderStatusBadge nativeID={'order-detail-status-pill'} status={status} />
          </View>

          <Text style={styles.serviceMainTitle}>
            {order?.title || order?.service?.name || order?.category?.name || 'Dịch vụ sửa chữa'}
          </Text>

          {/* Huy hieu chan doan AI kem anh su co */}
          {order?.imageUrl && (
            <View style={styles.aiIncidentCard}>
              <View style={styles.aiIncidentBadge}>
                <Ionicons name="sparkles" size={14} color={C.primary} />
                <Text style={styles.aiIncidentBadgeText}>
                  AI Chẩn đoán sự cố • Điểm nhận diện nhóm:{" "}
                  {order?.aiConfidence ? `${Math.round(Number(order.aiConfidence) * 100)}%` : 'Chưa xác định'}
                </Text>
              </View>
              <Image source={{ uri: order.imageUrl }} style={styles.aiIncidentImg} />
            </View>
          )}

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={17} color={C.primary} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Thời gian:</Text>
            <Text style={styles.infoValue}>
              {order?.scheduledAt || 'Cần thợ gấp (Làm ngay)'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={17} color={C.primary} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Địa chỉ:</Text>
            <Text style={styles.infoValue} numberOfLines={2}>
              {order?.addressText || 'Địa chỉ khách hàng'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={17} color={C.primary} style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Người đặt:</Text>
            <Text style={styles.infoValue}>
              {order?.customer?.name || order?.customerName || 'Khách hàng'}
              {order?.customer?.phone || order?.customerPhone ? ` • ${order?.customer?.phone || order?.customerPhone}` : ''}
            </Text>
          </View>

          {order?.note ? (
            <View style={styles.infoRow}>
              <Ionicons name="document-text-outline" size={17} color={C.primary} style={styles.infoIcon} />
              <Text style={styles.infoLabel}>Ghi chú:</Text>
              <Text style={styles.infoValue}>{order.note}</Text>
            </View>
          ) : null}

          <View style={styles.divider} />

          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Dự toán chi phí:</Text>
            <Text style={styles.priceValue}>
              {formatCurrency(Math.max(0, Number(order?.finalPrice ?? order?.estimatedPrice ?? order?.price,
                  ) - Number(order?.voucherDiscount || 0),
                ),
              )}
            </Text>
          </View>
        </View>

        {/* ── 3. THÔNG TIN THỢ PHỤ TRÁCH (Khi đã có thợ hoặc đang tiến hành) ─────── */}
        {!isAwaitingConfirm && !isCancelled && (order?.worker || isMatched || isEnRoute || isArrived || isInProgress || isAwaitingAcceptance || isAwaitingPayment) && (
          <>
              {/* Bản đồ định vị và lộ trình thời gian thực OSRM */}
              {isEnRoute ? (
                <WorkerTrackingMapView customerCoord={customerCoord} workerCoord={workerCoord}
              routeCoordinates={routeInfo?.coordinates || []} formattedEta={
                    !travel.stale && !travel.offline
                      ? routeInfo?.formattedEta
                      : null
                  }
                  history={travel.history}
                  capturedAt={travel.latest?.capturedAt}
                  stale={travel.stale}
                  offline={travel.offline}
                  motorcycle={order?.travelMode !== "CAR"}
                  onRetry={routeInfo?.retry} />
              ) : null}

              <View nativeID="order-detail-worker-card" style={styles.workerCard}>
                <View style={styles.workerAvatarCircle}>
                  <Ionicons name="person-outline" size={24} color={C.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={styles.workerName}>
                    {order?.worker?.fullName || order?.worker?.user?.name || order?.assignedWorker?.fullName || 'Kỹ thuật viên FixGo'}
                  </Text>
                  <Text style={styles.workerPhone}>
                    SĐT:{" "}
                    {order?.worker?.phone || order?.worker?.user?.phone || order?.assignedWorker?.phone || 'Chưa có số điện thoại'}
                  </Text>
                  <Text style={styles.workerRating}>
                    {Number(order.worker?.totalReviews) > 0
                  ? `Đánh giá: ${Number(order.worker.ratingAvg ?? order.worker.rating ?? 0).toFixed(1)} (${order.worker.totalReviews} đánh giá)`
                  : 'Chưa có đánh giá'}
                  </Text>
                </View>
                <TouchableOpacity
                nativeID="btn-call-assigned-worker"
                style={styles.callBtn}
                activeOpacity={0.8}
              >
                  <Ionicons name="call" size={18} color={C.onPrimary} />
                </TouchableOpacity>
              </View>
            </>
        )}

        <OrderReviewCard key={`review:${order.id}`} order={order} disabled={isOffline || refreshing || !!error} onSaved={refetch} />
        <OrderFeedbackCard key={`feedback:${order.id}`} order={order} disabled={isOffline || refreshing || !!error} />

        {/* ── 4. TIẾN TRÌNH THỰC HIỆN ĐƠN HÀNG ───────────────────────── */}
        <View nativeID="order-detail-timeline-card" style={styles.timelineCard}>
          <Text style={styles.timelineHeading}>Tiến trình đơn hàng</Text>

          <View style={styles.timelineItem}>
            <View style={styles.dotCompleted} />
            <View style={styles.timelineContent}>
              <Text style={styles.stepTitleActive}>
                1. Đã tiếp nhận yêu cầu
              </Text>
              <Text style={styles.stepSub}>
                Đơn hàng đã được ghi nhận trên hệ thống
              </Text>
            </View>
          </View>

          <View style={styles.timelineItem}>
            <View style={!isAwaitingConfirm ? styles.dotCompleted : styles.dotPendingActive} />
            <View style={styles.timelineContent}>
              <Text style={!isAwaitingConfirm ? styles.stepTitleActive : styles.stepTitleAmber}>
                2. Admin duyệt & Điều phối thợ
              </Text>
              <Text style={styles.stepSub}>
                {isAwaitingConfirm
                  ? 'Đang tìm thợ phù hợp. Trạng thái cập nhật khi có kết quả.'
                  : 'Đã hoàn tất duyệt và phân bổ thợ'}
              </Text>
            </View>
          </View>

          <View style={styles.timelineItem}>
            <View style={isInProgress || isCompleted || isAwaitingAcceptance || isAwaitingPayment ? styles.dotCompleted : styles.dotPending} />
            <View style={styles.timelineContent}>
              <Text style={isInProgress || isCompleted || isAwaitingAcceptance || isAwaitingPayment ? styles.stepTitleActive : styles.stepTitle}>
                3. Thợ đến làm việc
              </Text>
              <Text style={styles.stepSub}>
                Kiểm tra sự cố, khảo sát và sửa chữa tận nơi
              </Text>
            </View>
          </View>

          <View style={styles.timelineItem}>
            <View style={isCompleted ? styles.dotCompleted : isAwaitingAcceptance || isAwaitingPayment ? styles.dotPendingActive : styles.dotPending} />
            <View style={styles.timelineContent}>
              <Text style={isCompleted ? styles.stepTitleActive : isAwaitingAcceptance || isAwaitingPayment ? styles.stepTitleAmber : styles.stepTitle}>
                4. Nghiệm thu & Hoàn tất
              </Text>
              <Text style={styles.stepSub}>
                Khách hàng nghiệm thu hoàn tất dịch vụ và bảo hành
              </Text>
            </View>
          </View>
        </View>

        {/* ── 5. CÁC NÚT THAO TÁC ───────────────────────────────────── */}
        {status === 'CANCELLED' && order.cancellationReason ? (
          <View style={styles.card}>
            <Text style={{ color: C.textBody }}>
              Lý do hủy: {order.cancellationReason}
            </Text>
          </View>
        ) : null}
        <CancelOrderAction key={order.id} order={order} disabled={isOffline || refreshing || !!error}
          onCancel={(reason, fee) => orderService.cancelOrder(order.id, reason, fee)} onRefresh={refetch} />
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (C) => StyleSheet.create({
  completedHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md,
    },
  completedTitle: { flex: 1, color: C.textDark, fontSize: typography.body.fontSize, fontWeight: '700',
    },
  homeButton: { minHeight: componentSize.button, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: C.primary, borderRadius: radius.control, padding: spacing.md,
    },
  homeButtonText: { color: C.onPrimary, fontSize: typography.label.fontSize, fontWeight: '700',
    },
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: C.bg,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: typography.caption.fontSize,
    color: C.textSub,
    fontFamily: 'Inter_500Medium',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: C.surface,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.control,
    backgroundColor: C.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: C.textDark,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },

  // Banner trạng thái
  awaitingBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: C.amberLight,
    borderWidth: 1,
    borderColor: C.amberLight,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.md,
  },
  bannerIconCircle: {
    width: 42,
    height: 42,
    borderRadius: radius.card,
    backgroundColor: C.amberLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.none,
  },
  awaitingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  awaitingTitle: {
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: C.amber,
  },
  countdownBadge: {
    backgroundColor: C.amberLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.none,
    borderRadius: radius.compact,
    borderWidth: 1,
    borderColor: C.amberLight,
  },
  countdownText: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_600SemiBold',
    color: C.amber,
  },
  awaitingSub: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_400Regular',
    color: C.amber,
    lineHeight: typography.caption.lineHeight,
  },
  cancelledBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.dangerLight,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.md,
  },
  cancelledTitle: {
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: C.danger,
    marginBottom: spacing.none,
  },
  cancelledSub: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_400Regular',
    color: C.danger,
    lineHeight: typography.caption.lineHeight,
  },

  // Card thông tin đơn hàng
  card: {
    backgroundColor: C.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: C.textDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  orderCodeBadge: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_700Bold',
    color: C.primary,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.control,
    backgroundColor: C.surfaceMuted,
  },
  pillAmber: {
    backgroundColor: C.amberLight,
    borderWidth: 1,
    borderColor: C.amberLight,
  },
  pillGreen: {
    backgroundColor: C.emeraldLight,
    borderWidth: 1,
    borderColor: C.emeraldLight,
  },
  pillBlue: {
    backgroundColor: C.primaryLight,
    borderWidth: 1,
    borderColor: C.primaryLight,
  },
  pillRed: {
    backgroundColor: C.dangerLight,
    borderWidth: 1,
    borderColor: C.dangerBorder,
  },
  statusPillText: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_600SemiBold',
    color: C.textSub,
  },
  textAmber: {
    color: C.amber,
  },
  textGreen: {
    color: C.emerald,
  },
  textBlue: {
    color: C.primary,
  },
  textRed: {
    color: C.danger,
  },
  serviceMainTitle: {
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: C.textDark,
    marginBottom: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: C.surfaceMuted,
    marginVertical: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  infoIcon: {
    marginRight: spacing.sm,
    marginTop: spacing.none,
  },
  infoLabel: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_500Medium',
    color: C.textSub,
    width: 80,
  },
  infoValue: {
    flex: 1,
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_600SemiBold',
    color: C.textBody,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  priceLabel: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_500Medium',
    color: C.textBody,
  },
  priceValue: {
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: C.primary,
  },

  // Worker Card
  workerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: C.border,
  },
  workerAvatarCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.card,
    backgroundColor: C.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  workerAvatarText: {
    fontSize: typography.title.fontSize,
  },
  workerName: {
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_700Bold',
    color: C.textDark,
  },
  workerPhone: {
    fontSize: typography.caption.fontSize,
    color: C.primary,
    marginTop: spacing.none,
  },
  workerRating: {
    fontSize: typography.caption.fontSize,
    color: C.textSub,
    marginTop: spacing.none,
  },
  callBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.card,
    backgroundColor: C.emerald,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Timeline
  timelineCard: {
    backgroundColor: C.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: C.border,
  },
  timelineHeading: {
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: C.textDark,
    marginBottom: spacing.lg,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  dotCompleted: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: C.emerald,
    marginTop: spacing.xs,
    marginRight: spacing.md,
  },
  dotPendingActive: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: C.amber,
    marginTop: spacing.xs,
    marginRight: spacing.md,
  },
  dotPending: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: C.border,
    marginTop: spacing.xs,
    marginRight: spacing.md,
  },
  timelineContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_500Medium',
    color: C.textSub,
  },
  stepTitleAmber: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: C.amber,
  },
  stepTitleActive: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: C.emerald,
  },
  stepSub: {
    fontSize: typography.caption.fontSize,
    color: C.textMuted,
    marginTop: spacing.none,
  },

  // Actions
  actionsContainer: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  demoApproveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.emerald,
    paddingVertical: spacing.md,
    borderRadius: radius.control,
  },
  demoApproveBtnText: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color: C.onPrimary,
  },
  cancelOrderBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    paddingVertical: spacing.md,
    borderRadius: radius.control,
  },
  cancelOrderBtnText: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_600SemiBold',
    color: C.danger,
  },
  aiIncidentCard: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    backgroundColor: C.primaryLight,
    borderRadius: radius.control,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: C.primaryLight,
  },
  aiIncidentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  aiIncidentBadgeText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: C.primary,
  },
  aiIncidentImg: {
    width: '100%',
    height: 140,
    borderRadius: radius.compact,
    backgroundColor: C.border,
  },
  errorCard: {
    backgroundColor: C.surface,
    borderRadius: radius.card,
    padding: spacing.section,
    alignItems: 'center',
    marginHorizontal: spacing.section,
    borderWidth: 1,
    borderColor: C.border,
    width: '88%',
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: C.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  errorTitle: {
    fontSize: typography.body.fontSize,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    color: C.textDark,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  errorSub: {
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_400Regular',
    color: C.textSub,
    textAlign: 'center',
    lineHeight: typography.caption.lineHeight,
    marginBottom: spacing.xl,
  },
  errorBtnRow: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    justifyContent: 'center',
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: C.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: C.onPrimary,
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: C.surfaceMuted,
    paddingVertical: spacing.md,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: C.textBody,
    fontSize: typography.caption.fontSize,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.amberLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.control,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: C.amberLight,
  },
  offlineBannerText: {
    flex: 1,
    fontSize: typography.caption.fontSize,
    color: C.amber,
    fontFamily: 'Inter_500Medium',
  },
  offlineRetryBtn: {
    backgroundColor: C.amber,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  offlineRetryText: {
    color: C.onPrimary,
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
  },
});

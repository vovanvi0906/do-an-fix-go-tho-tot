import { AvailabilityCard } from '../../../src/features/home/components/AvailabilityCard';
import { radius, spacing, typography } from '../../../src/theme/tokens';
// sizefile-exception: Legacy dashboard retains availability and offer logic; presentation is extracted into home components.
import { getAvailabilityPosition } from '../../../src/features/availability/getAvailabilityPosition';
import { availabilityChange } from '../../../src/features/availability/availabilityChange';
import { prepareBackgroundAvailability, startBackgroundAvailability, stopBackgroundAvailability } from '../../../src/features/availability/backgroundAvailability';
import { WalletStatusBanner } from '../../../src/features/wallet';
import { WorkerApprovalForm } from "../../../src/features/auth/components/WorkerApprovalForm";
import { profileRestriction } from "../../../src/features/auth/services/workerEligibility";
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import { AppAlert as Alert } from '../../../src/components/feedback/appAlert';
import * as Location from "expo-location";
import { apiClient } from "../../../src/services/api/apiClient";
import { useRouter, useFocusEffect } from "expo-router";
import { Radio, PauseCircle, Bell, TriangleAlert, ArrowUpRight, Briefcase, Star, Wrench } from 'lucide-react-native';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card, Section, money, orderStatus, useWorkerUI } from "../../../src/features/workbench/WorkerUI";
import { useWorkerPresenceLocation } from "../../../src/hooks/useWorkerPresenceLocation";
const ICONS = {
  radio: Radio,
  "pause-circle": PauseCircle,
  notifications: Bell,
  "notifications-outline": Bell,
  "alert-circle": TriangleAlert,
};
const Ionicons = ({ name, ...props }) => {
  const Icon = ICONS[name] || Briefcase;
  return <Icon {...props} />;
};
import { orderService } from "../../../src/services/api/orderService";
import { socketService } from "../../../src/services/socket/socketService";
import { useOrderRecovery } from "../../../src/features/orders/hooks/useOrderRecovery";
import { useWorkerOfferRecovery } from "../../../src/features/orders/hooks/useWorkerOfferRecovery";
import { workerOfferRemaining } from "../../../src/features/orders/utils/workerOffer";
import { useIncomingOrderAlert } from "../../../src/features/settings/useIncomingOrderAlert";
import { useAuth } from "../../../src/features/auth";
import { useWorkerFaceStatus } from "../../../src/features/face-verification/hooks/useWorkerFaceStatus";
import { faceShortLabel } from "../../../src/features/face-verification/utils/faceStatus";

export default function WorkerDashboardScreen() {
  const { C, u } = useWorkerUI();
  const styles = React.useMemo(() => createStyles(C), [C]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  // State
  const [isOnline, setIsOnline] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const statusLock = useRef(false);
  const confirmedOnline = useRef(null);
  const loadProfile = useCallback(async () => {
    const version = availabilityChange.version;
    const response = await apiClient.get("/workers/me");
    const profile = response.data || response;
    if ((statusLock.current || version !== availabilityChange.version) && confirmedOnline.current !== null) {
      return { ...profile, isOnline: confirmedOnline.current };
    }
    return profile;
  }, []);
  const {
    data: profile,
    error: profileError,
    loading: profileLoading,
    reload: reloadProfile,
  } = useOrderRecovery(loadProfile, user?.id);
  const {
    status: faceStatus,
    loading: faceLoading,
    error: faceError,
    reload: reloadFaceStatus,
  } = useWorkerFaceStatus();
  useFocusEffect(
    useCallback(() => {
      reloadFaceStatus();
    }, [reloadFaceStatus]),
  );
  useEffect(() => {
    if (!statusLock.current && typeof profile?.isOnline === 'boolean') {
      confirmedOnline.current = profile.isOnline;
      setIsOnline(profile.isOnline);
    }
  }, [profile]);
  const [incomingOrder, setIncomingOrder] = useState(null);
  const seenOffers = useRef(new Set());
  useEffect(() => { seenOffers.current = new Set(); }, [user?.id]);
  const [countdown, setCountdown] = useState(30);
  const [isAccepting, setIsAccepting] = useState(false);
  const [conflictMessage, setConflictMessage] = useState("");
  useIncomingOrderAlert(conflictMessage || isAccepting ? null : incomingOrder?.orderId, user?.id);
  const loadActive = useCallback(
    () => orderService.getCurrentWorkerOrder(),
    [],
  );
  const {
    data: activeOrder,
    loading: activeLoading,
    error: activeError,
    reload: reloadActive,
  } = useOrderRecovery(loadActive, user?.id);
  useWorkerPresenceLocation(isOnline && !isChangingStatus, Boolean(activeOrder));
  const showOffer = useCallback(offer => {
    const remaining = workerOfferRemaining(offer);
    if (!remaining) return;
    setIncomingOrder(offer);
    setCountdown(remaining);
    setConflictMessage("");
  }, []);
  useWorkerOfferRecovery(
    isOnline && !isChangingStatus && !activeLoading && !activeError && !activeOrder && !incomingOrder && !isAccepting,
    seenOffers,
    showOffer,
  );

  useFocusEffect(
    useCallback(() => {
      if (!activeOrder?.id) return;
      socketService.joinOrderRoom(activeOrder.id);
      return () => socketService.leaveOrderRoom(activeOrder.id);
    }, [activeOrder?.id]),
  );

  const changeAvailability = async (online) => {
    if (statusLock.current) return;
    statusLock.current = true;
    availabilityChange.begin();
    setIsChangingStatus(true);
    setIsOnline(online);
    if (!online) setIncomingOrder(null);
    try {
      if (online) {
        const restriction = profileRestriction(profile);
        if (restriction) throw new Error(restriction);
      }
      let coords = {};
      if (online) {
        await prepareBackgroundAvailability();
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== "granted")
          throw new Error("Cần quyền vị trí để bật nhận đơn");
        const position = await getAvailabilityPosition();
        coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        socketService.connect();
      }
      const response = await apiClient.patch("/workers/status", {
        isOnline: online,
        ...coords,
      });
      const ack = response.data || response;
      if (ack.isOnline !== online)
        throw new Error("Máy chủ chưa xác nhận trạng thái nhận đơn");
      confirmedOnline.current = ack.isOnline;
      if (online) {
        try {
          if (!await startBackgroundAvailability(user.id)) throw new Error('Chưa khởi động được nhận đơn nền. Kiểm tra quyền vị trí của FixGo.');
        } catch (error) {
          await apiClient.patch('/workers/status', { isOnline: false });
          confirmedOnline.current = false;
          setIsOnline(false);
          throw error;
        }
      } else await stopBackgroundAvailability();
      confirmedOnline.current = ack.isOnline;
      setIsOnline(ack.isOnline);
    } catch (error) {
      setIsOnline(confirmedOnline.current ?? false);
      Alert.alert("Chưa cập nhật trạng thái", error.message);
    } finally {
      availabilityChange.end();
      statusLock.current = false;
      setIsChangingStatus(false);
    }
  };

  useEffect(() => {
    // 1. Kết nối Socket.IO
    socketService.connect();

    // 2. Lắng nghe đơn hàng mới được broadcast tới thợ (order.new)
    const handleNewOrder = (orderData) => {
      console.log("🔔 [Worker Socket] Có đơn hàng mới phát sóng:", orderData);
      if (isOnline && !statusLock.current && !activeLoading && !activeError && !activeOrder) {
        if (!orderData?.orderId || !workerOfferRemaining(orderData) || seenOffers.current.has(orderData.orderId)) return;
        seenOffers.current.add(orderData.orderId);
        showOffer(orderData);
      }
    };

    // 3. Lắng nghe sự kiện đơn bị người khác nhận (order.taken)
    const handleOrderTaken = (data) => {
      console.log("ℹ️ [Worker Socket] Đơn hàng đã có người nhận:", data);
      if (incomingOrder && incomingOrder.orderId === data.orderId) {
        setConflictMessage("Đơn hàng đã có thợ khác nhận!");
        setTimeout(() => {
          setIncomingOrder(null);
          setConflictMessage("");
        }, 2000);
      }
    };

    const handleWalletSync = () => {
      reloadProfile();
    };

    socketService.on("order.new", handleNewOrder);
    socketService.on("order.taken", handleOrderTaken);
    socketService.on("wallet:policy_updated", handleWalletSync);
    socketService.on("wallet:updated", handleWalletSync);

    return () => {
      socketService.off("order.new", handleNewOrder);
      socketService.off("order.taken", handleOrderTaken);
      socketService.off("wallet:policy_updated", handleWalletSync);
      socketService.off("wallet:updated", handleWalletSync);
    };
  }, [isOnline, incomingOrder, activeLoading, activeError, activeOrder, reloadProfile, showOffer]);

  // Bộ đếm ngược 30 giây cho đơn hàng đến
  useEffect(() => {
    let timer;
    if (incomingOrder && countdown > 0 && !conflictMessage) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            setIncomingOrder(null); // Tự động đóng popup khi hết giờ
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [incomingOrder, countdown, conflictMessage]);

  // Xử lý sự kiện Thợ bấm Nhận đơn
  const handleAcceptOrder = async () => {
    if (
      !incomingOrder ||
      statusLock.current ||
      !isOnline ||
      isAccepting ||
      activeOrder ||
      activeLoading ||
      activeError
    )
      return;
    setIsAccepting(true);
    setConflictMessage("");
    const acceptedOrderId = incomingOrder.orderId;

    try {
      console.log(`⚡ [Worker] Gửi yêu cầu nhận đơn #${incomingOrder.orderId}`);
      const res = await orderService.acceptOrder(acceptedOrderId);

      console.log("🎉 [Worker] Nhận đơn thành công 200 OK:", res);
      setIncomingOrder(null);
      router.push(`/(worker)/job/${acceptedOrderId}`);
      void reloadActive();
    } catch (error) {
      console.error("❌ [Worker Accept Error]:", error.message);
      // BẮT LỖI TRANH CHẤP RACE CONDITION (HTTP 409 Conflict)
      const errorMsg =
        error.message.includes("409") || error.message.includes("thợ khác nhận")
          ? "Đơn đã có người nhận"
          : error.message || "Không thể nhận đơn";

      setConflictMessage(errorMsg);

      // Tự động đóng popup sau 2 giây
      setTimeout(() => {
        setIncomingOrder(null);
        setConflictMessage("");
      }, 2500);
    } finally {
      setIsAccepting(false);
    }
  };

  return (
    <View nativeID="worker-home-container" style={styles.container}>
      <ScrollView
        nativeID="worker-home-scroll"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
      <View
        nativeID="worker-home-header"
        style={[styles.header, { paddingTop: insets.top + spacing.lg }]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Mở hồ sơ cá nhân"
            onPress={() => router.push("/(worker)/(tabs)/profile")}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>
              {(profile?.fullName || user?.name || "F").trim().slice(0, 1)}
            </Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.subText}>
              {new Date().getHours() < 12
                ? "Chào buổi sáng"
                : new Date().getHours() < 18
                  ? "Chào buổi chiều"
                  : "Chào buổi tối"}
            </Text>
            <Text style={styles.welcomeText} numberOfLines={1}>
              {profile?.fullName || user?.fullName || user?.name || "Đối tác"}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Mở thông báo"
            onPress={() => router.push("/(worker)/(tabs)/notifications")}
            style={[styles.avatar, { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line }]}
          >
            <Ionicons name="notifications-outline" size={20} color={C.ink} />
          </TouchableOpacity>
        </View>
        <AvailabilityCard
          online={isOnline}
          busy={isChangingStatus}
          disabled={isChangingStatus || (!isOnline && (profileLoading || !!profileRestriction(profile)))}
          onChange={changeAvailability}
          face={faceShortLabel({ loading: faceLoading, error: faceError, status: faceStatus })}
          onFacePress={() => router.push({ pathname: "/(worker)/verification/face", params: { mode: "enrollment" } })}
        />
      </View>
      <View style={{ paddingHorizontal: spacing.xl }}>
        {profileError ? (
          <TouchableOpacity onPress={reloadProfile}>
            <Text>{profileError} — Thử lại</Text>
          </TouchableOpacity>
        ) : null}
        {profileRestriction(profile) ? (
          <Text accessibilityRole="alert">{profileRestriction(profile)}</Text>
        ) : null}
        {["DRAFT", "REJECTED"].includes(profile?.approvalStatus) ? (
          <WorkerApprovalForm
            key={`${user?.id}:${profile.approvalStatus}`}
            profile={profile}
            onSaved={reloadProfile}
          />
        ) : null}

        {profile ? (
          <WalletStatusBanner
            balance={profile.walletBalance ?? profile.workerWallet?.balance ?? 0}
            minimumBalance={profile.minimumBalance}
            canAcceptOrders={profile.canAcceptOrders}
            loading={profileLoading}
            onPress={() => router.push("/(worker)/wallet")}
          />
        ) : null}

        {/* Đơn hàng đang thực hiện (nếu có) */}
        {activeLoading ? (
          <ActivityIndicator accessibilityLabel="Đang khôi phục công việc" />
        ) : null}
        {activeError ? (
          <TouchableOpacity
            nativeID="worker-active-order-retry"
            onPress={reloadActive}
          >
            <Text>{activeError} — Thử lại</Text>
          </TouchableOpacity>
        ) : null}
        {!activeLoading && !activeError && !activeOrder ? (
          <Card style={{ padding: spacing.lg }}>
            <View style={{ flexDirection: "row", gap: spacing.md, alignItems: "center" }}>
              <View style={u.icon}><Briefcase size={22} color={C.green} /></View>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text style={[u.rowTitle, { fontSize: 16 }]}>{isOnline ? "Đang tìm công việc phù hợp" : "Công việc tiếp theo đang chờ"}</Text>
                <Text style={{ color: C.muted, fontSize: 14, lineHeight: 20 }}>{isOnline ? "Bạn sẽ nhận được thông báo khi có đơn mới." : "Lịch hẹn và công việc đã nhận nằm ở đây."}</Text>
              </View>
            </View>
            <TouchableOpacity accessibilityRole="button" onPress={() => router.push("/(worker)/(tabs)/jobs")}
              style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 48, borderTopWidth: 1, borderTopColor: C.line, marginTop: spacing.md, paddingTop: spacing.sm }}>
              <Text style={{ color: C.green, fontWeight: "600", fontSize: 14 }}>Xem công việc của bạn</Text>
              <ArrowUpRight size={18} color={C.green} />
            </TouchableOpacity>
          </Card>
        ) : null}
        {activeOrder ? (
          <View
            nativeID="worker-active-order-card"
            style={styles.activeOrderCard}
          >
            <View style={styles.activeOrderHeader}>
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>ĐƠN ĐANG THỰC HIỆN</Text>
              </View>
              <Text style={styles.activeOrderPrice}>
                {money(activeOrder.finalPrice ?? activeOrder.estimatedPrice)}
              </Text>
            </View>

            <Text
              style={{
                fontSize: typography.caption.fontSize,
                color: C.green,
                fontWeight: "600",
                marginBottom: spacing.sm,
              }}
            >
              {orderStatus[activeOrder.status] || "Đang cập nhật"}
            </Text>
            <Text style={styles.activeServiceName}>
              {activeOrder.service?.name ||
                activeOrder.category?.name ||
                "Chưa có tên dịch vụ"}
            </Text>
            <Text style={styles.activeAddress}>
              📍 {activeOrder.addressText || "Chưa có địa chỉ"}
            </Text>

            <TouchableOpacity
              nativeID="btn-worker-view-active-order"
              style={styles.viewOrderDetailBtn}
              onPress={() => router.push(`/(worker)/job/${activeOrder.id}`)}
            >
              <Text style={styles.viewOrderDetailText}>
                Xem chi tiết công việc
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Hoạt động hôm nay */}
        <View style={{ marginTop: spacing.md, marginBottom: spacing.sm }}>
          <Section title="Hoạt động hôm nay" />
        </View>
        <View nativeID="worker-stats-row" style={styles.statsRow}>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push("/(worker)/(tabs)/earnings")}
          >
            <Briefcase size={18} color={C.green} />
            <Text style={styles.statNumber}>0 đ</Text>
            <Text style={styles.statLabel}>Thu nhập hôm nay</Text>
          </TouchableOpacity>
          <View style={styles.statCard}>
            <Wrench size={18} color={C.green} />
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>Hoàn thành</Text>
          </View>
          <View style={styles.statCard}>
            <Star size={18} color={C.amber} />
            <Text style={styles.statNumber}>{activeOrder ? 1 : 0}</Text>
            <Text style={styles.statLabel}>Đang xử lý</Text>
          </View>
        </View>
      </View>
      </ScrollView>

      {/* POPUP MODAL NHẬN ĐƠN MỚI KÈM BỘ ĐẾM NGƯỢC 30s */}
      <Modal visible={!!incomingOrder} transparent animationType="slide">
        <View
          nativeID="modal-incoming-order-overlay"
          style={styles.modalOverlay}
        >
          <View
            nativeID="worker-incoming-order-card"
            style={styles.incomingCard}
          >
            {/* Header popup */}
            <View style={styles.incomingHeader}>
              <View style={styles.bellBadge}>
                <Ionicons name="notifications" size={24} color={C.amber} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text style={styles.incomingTitle}>CÓ ĐƠN HÀNG MỚI!</Text>
                <Text style={styles.incomingDistance}>
                  Cách bạn ~ {incomingOrder?.distanceKm ?? "—"} km
                </Text>
              </View>
              {/* Vòng đếm ngược */}
              <View style={styles.countdownBadge}>
                <Text style={styles.countdownText}>{countdown}s</Text>
              </View>
            </View>

            {/* Thông báo tranh chấp 409 Conflict nếu có */}
            {conflictMessage ? (
              <View style={styles.conflictBox}>
                <Ionicons name="alert-circle" size={20} color={C.error} />
                <Text style={styles.conflictText}>{conflictMessage}</Text>
              </View>
            ) : null}

            {/* Chi tiết đơn */}
            <View style={styles.orderDetailsBox}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Dịch vụ:</Text>
                <Text style={styles.detailValueBold}>
                  {incomingOrder?.service?.name || "Sửa chữa điện nước"}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Thù lao ước tính:</Text>
                <Text style={styles.detailPrice}>
                  {money(
                    incomingOrder?.totalPrice ?? incomingOrder?.estimatedPrice,
                  )}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Địa chỉ:</Text>
                <Text style={styles.detailAddress} numberOfLines={2}>
                  {incomingOrder?.pickupAddress ||
                    incomingOrder?.addressText ||
                    "Xem địa chỉ trong chi tiết đơn"}
                </Text>
              </View>

              {incomingOrder?.note ? (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Ghi chú:</Text>
                  <Text style={styles.detailNote}>{incomingOrder.note}</Text>
                </View>
              ) : null}
            </View>

            {/* Nút Nhận Đơn & Từ Chối */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                nativeID="btn-decline-incoming-order"
                style={styles.declineBtn}
                onPress={() => setIncomingOrder(null)}
                disabled={isAccepting}
              >
                <Text style={styles.declineText}>Bỏ qua</Text>
              </TouchableOpacity>

              <TouchableOpacity
                nativeID="btn-accept-incoming-order"
                style={
                  isAccepting ? styles.acceptBtnDisabled : styles.acceptBtn
                }
                onPress={handleAcceptOrder}
                disabled={isAccepting || !!conflictMessage}
                activeOpacity={0.85}
              >
                {isAccepting ? (
                  <ActivityIndicator color={C.onPrimary} size="small" />
                ) : (
                  <Text style={styles.acceptText}>
                    NHẬN ĐƠN NGAY ({countdown}s)
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (C) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    backgroundColor: C.bg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    borderBottomWidth: 0,
  },
  welcomeText: {
    fontSize: typography.section.fontSize,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: C.ink,
  },
  subText: {
    fontSize: typography.caption.fontSize,
    color: C.muted,
    marginTop: spacing.none,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: radius.card,
    backgroundColor: C.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: typography.title.fontSize, fontWeight: "700", color: C.green },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  bannerOnline: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.mint,
    borderWidth: 0,
    borderRadius: radius.card,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  bannerOffline: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.input,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: radius.card,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  bannerTitleOnline: {
    fontSize: typography.caption.fontSize,
    fontWeight: "700",
    color: C.green,
  },
  bannerTitleOffline: {
    fontSize: typography.caption.fontSize,
    fontWeight: "700",
    color: C.muted,
  },
  bannerSub: {
    fontSize: typography.caption.fontSize,
    color: C.muted,
    marginTop: spacing.none,
  },
  activeOrderCard: {
    backgroundColor: C.paper,
    borderRadius: radius.card,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: C.line,
    marginBottom: spacing.lg,
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  activeOrderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  activeBadge: {
    backgroundColor: C.infoBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.compact,
  },
  activeBadgeText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: C.info,
  },
  activeOrderPrice: {
    fontSize: typography.section.fontSize,
    fontWeight: '700',
    color: C.green,
  },
  activeServiceName: {
    fontSize: typography.body.fontSize,
    fontWeight: "700",
    color: C.ink,
    marginBottom: spacing.xs,
  },
  activeAddress: {
    fontSize: typography.caption.fontSize,
    color: C.muted,
    marginBottom: spacing.md,
  },
  viewOrderDetailBtn: {
    backgroundColor: C.green,
    height: 48,
    borderRadius: radius.control,
    justifyContent: "center",
    alignItems: "center",
  },
  viewOrderDetailText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: C.onPrimary,
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: C.paper,
    borderRadius: radius.control,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    alignItems: "flex-start",
    borderWidth: 1,
    borderColor: C.line,
  },
  statNumber: {
    fontSize: typography.section.fontSize,
    fontWeight: '700',
    fontVariant: ["tabular-nums"],
    color: C.ink,
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: typography.caption.fontSize,
    color: C.muted,
    lineHeight: typography.caption.lineHeight,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  incomingCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: C.paper,
    borderRadius: radius.card,
    padding: spacing.xl,
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  incomingHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  bellBadge: {
    width: 44,
    height: 44,
    borderRadius: radius.card,
    backgroundColor: C.warningBg,
    justifyContent: "center",
    alignItems: "center",
  },
  incomingTitle: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: C.amber,
  },
  incomingDistance: {
    fontSize: typography.caption.fontSize,
    color: C.muted,
    fontWeight: "600",
  },
  countdownBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.card,
    backgroundColor: C.errorBg,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: C.error,
  },
  countdownText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: C.error,
  },
  conflictBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.errorBg,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  conflictText: {
    marginLeft: spacing.sm,
    fontSize: typography.caption.fontSize,
    fontWeight: "700",
    color: C.error,
  },
  orderDetailsBox: {
    backgroundColor: C.bg,
    borderRadius: radius.card,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: C.line,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  detailLabel: {
    fontSize: typography.caption.fontSize,
    color: C.muted,
    width: 100,
  },
  detailValueBold: {
    flex: 1,
    fontSize: typography.caption.fontSize,
    fontWeight: "700",
    color: C.ink,
    textAlign: "right",
  },
  detailPrice: {
    flex: 1,
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: C.green,
    textAlign: "right",
  },
  detailAddress: {
    flex: 1,
    fontSize: typography.caption.fontSize,
    color: C.ink,
    textAlign: "right",
  },
  detailNote: {
    flex: 1,
    fontSize: typography.caption.fontSize,
    color: C.amber,
    fontStyle: "italic",
    textAlign: "right",
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  declineBtn: {
    flex: 1,
    backgroundColor: C.input,
    height: 48,
    borderRadius: radius.control,
    justifyContent: "center",
    alignItems: "center",
  },
  declineText: {
    fontSize: typography.caption.fontSize,
    fontWeight: "700",
    color: C.muted,
  },
  acceptBtn: {
    flex: 2,
    backgroundColor: C.primary,
    height: 48,
    borderRadius: radius.control,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  acceptBtnDisabled: {
    flex: 2,
    backgroundColor: C.disabled,
    height: 48,
    borderRadius: radius.control,
    justifyContent: "center",
    alignItems: "center",
  },
  acceptText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    color: C.onPrimary,
    letterSpacing: 0.5,
  },
});

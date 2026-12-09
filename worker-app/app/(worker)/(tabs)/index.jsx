// sizefile-exception: Legacy dashboard screen exceeds line limit; edits scoped strictly to realtime wallet threshold banner.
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
  Switch,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";
import * as Location from "expo-location";
import { apiClient } from "../../../src/services/api/apiClient";
import { useRouter, useFocusEffect } from "expo-router";
import {
  Radio,
  PauseCircle,
  Bell,
  TriangleAlert,
  ScanLine,
  ArrowUpRight,
  ChevronRight,
  Briefcase,
  Star,
  Wrench,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card, Section, money, orderStatus, useWorkerUI } from "../../../src/features/workbench/WorkerUI";
import { useWorkerPresenceLocation } from "../../../src/hooks/useWorkerPresenceLocation";
const ICONS = {
  radio: Radio,
  "pause-circle": PauseCircle,
  notifications: Bell,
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
  useWorkerPresenceLocation(isOnline, Boolean(activeOrder));
  const showOffer = useCallback(offer => {
    setIncomingOrder(offer);
    setCountdown(offer.countdownSeconds || 30);
    setConflictMessage("");
  }, []);
  useWorkerOfferRecovery(
    isOnline && !activeLoading && !activeError && !activeOrder && !incomingOrder && !isAccepting,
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

  const [isChangingStatus, setIsChangingStatus] = useState(false);

  const changeAvailability = async (online) => {
    if (statusLock.current) return;
    statusLock.current = true;
    availabilityChange.begin();
    setIsChangingStatus(true);
    try {
      if (online) {
        if (activeLoading || activeError || activeOrder)
          throw new Error(
            "Cần hoàn tất hoặc kiểm tra công việc hiện tại trước khi nhận đơn mới",
          );
        const profile = await loadProfile();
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
      void reloadProfile();
      if (!online) setIncomingOrder(null);
    } catch (error) {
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
      if (isOnline && !activeLoading && !activeError && !activeOrder) {
        if (!orderData?.orderId || seenOffers.current.has(orderData.orderId)) return;
        seenOffers.current.add(orderData.orderId);
        setIncomingOrder(orderData);
        setCountdown(orderData.countdownSeconds || 30);
        setConflictMessage("");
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
  }, [isOnline, incomingOrder, activeLoading, activeError, activeOrder, reloadProfile]);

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
      <View
        nativeID="worker-home-header"
        style={[styles.header, { paddingTop: insets.top + 12 }]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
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
            style={styles.avatar}
          >
            <Ionicons name="notifications-outline" size={20} color={C.ink} />
          </TouchableOpacity>
        </View>
        <View
          nativeID="worker-toggle-online-switch"
          style={styles.onlineToggleBox}
        >
          <View style={{ flex: 1, gap: 7 }}>
            <Text style={styles.heroEyebrow}>TRẠNG THÁI LÀM VIỆC</Text>
            <Text style={isOnline ? styles.onlineText : styles.offlineText}>
              {isOnline ? "ĐANG BẬT NHẬN ĐƠN" : "TẠM NGHỈ"}
            </Text>
            <Text style={styles.heroSub}>
              {isChangingStatus ? "Đang cập nhật trạng thái…" : isOnline
                ? "Sẵn sàng cho công việc tiếp theo"
                : "Bật nhận việc khi bạn đã sẵn sàng"}
            </Text>
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: "/(worker)/verification/face",
                  params: { mode: "enrollment" },
                })
              }
              style={{ marginTop: 4 }}
              nativeID="worker-home-face-status"
              accessibilityRole="button"
            >
              <Text style={{ color: "#A7F3D0", fontSize: 12, fontWeight: "600" }}>
                {(() => {
                  const face = faceShortLabel({ loading: faceLoading, error: faceError, status: faceStatus });
                  return face.enrolled ? `✓ ${face.text}` : face.tone === "muted" ? face.text : `${face.text} — Bấm để xem ›`;
                })()}
              </Text>
            </TouchableOpacity>
          </View>
          {isChangingStatus && <ActivityIndicator accessibilityLabel="Đang cập nhật trạng thái nhận đơn" color={C.paper} />}
          <Switch
            accessibilityLabel="Bật nhận đơn"
            accessibilityState={{ busy: isChangingStatus }}
            value={isOnline}
            onValueChange={changeAvailability}
            disabled={
              isChangingStatus ||
              (!isOnline && profileLoading) ||
              (!isOnline &&
                (!!profileRestriction(profile) ||
                  !!activeOrder ||
                  activeLoading ||
                  !!activeError))
            }
            trackColor={{ false: "#42645B", true: "#7EE8BF" }}
            thumbColor={C.paper}
          />
        </View>
      </View>

      <ScrollView
        nativeID="worker-home-scroll"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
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
          <Card style={{ alignItems: "center", gap: 6, paddingVertical: 16 }}>
            <View style={u.icon}>
              <Briefcase size={24} color={C.green} />
            </View>
            <Text style={u.section}>
              {isOnline ? "Đang chờ công việc mới" : "Đang ngoại tuyến"}
            </Text>
            <Text style={[u.body, { textAlign: "center" }]}>
              {isOnline
                ? "Đơn phù hợp sẽ được gửi đến bạn ngay."
                : "Bật công tắc nhận đơn ở trên để bắt đầu làm việc."}
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/(worker)/(tabs)/jobs")}
              style={{
                flexDirection: "row",
                gap: 6,
                alignItems: "center",
                padding: 8,
              }}
            >
              <Text style={{ color: C.green, fontWeight: "700", fontSize: 13 }}>
                Xem công việc của bạn
              </Text>
              <ArrowUpRight size={16} color={C.green} />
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
                fontSize: 12,
                color: C.green,
                fontWeight: "600",
                marginBottom: 8,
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
        <View style={{ marginTop: 14, marginBottom: 10 }}>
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
              <View style={{ flex: 1, marginLeft: 10 }}>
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
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 16,
    borderBottomWidth: 0,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.5,
    color: C.ink,
  },
  subText: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 17,
    backgroundColor: C.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 22, fontWeight: "700", color: C.green },
  heroEyebrow: {
    fontSize: 9,
    color: C.heroMuted,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  heroSub: { fontSize: 12, color: C.heroMuted, lineHeight: 18 },
  onlineToggleBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.navy,
    borderRadius: 24,
    padding: 23,
    marginTop: 22,
  },
  onlineText: { fontSize: 18, fontWeight: "800", color: C.onHero },
  offlineText: { fontSize: 20, fontWeight: "800", color: C.onHero },
  faceShortcut: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    backgroundColor: C.paper,
    borderRadius: 20,
    padding: 17,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.line,
  },
  scrollContent: {
    padding: 22,
    paddingTop: 4,
    paddingBottom: 32,
  },
  bannerOnline: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.mint,
    borderWidth: 0,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  bannerOffline: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.input,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  bannerTitleOnline: {
    fontSize: 14,
    fontWeight: "700",
    color: C.green,
  },
  bannerTitleOffline: {
    fontSize: 14,
    fontWeight: "700",
    color: C.muted,
  },
  bannerSub: {
    fontSize: 11,
    color: C.muted,
    marginTop: 2,
  },
  activeOrderCard: {
    backgroundColor: C.paper,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1.5,
    borderColor: C.line,
    marginBottom: 16,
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
    marginBottom: 8,
  },
  activeBadge: {
    backgroundColor: C.infoBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: C.info,
  },
  activeOrderPrice: {
    fontSize: 18,
    fontWeight: "800",
    color: C.green,
  },
  activeServiceName: {
    fontSize: 16,
    fontWeight: "700",
    color: C.ink,
    marginBottom: 4,
  },
  activeAddress: {
    fontSize: 13,
    color: C.muted,
    marginBottom: 14,
  },
  viewOrderDetailBtn: {
    backgroundColor: C.green,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  viewOrderDetailText: {
    fontSize: 13,
    fontWeight: "800",
    color: C.onPrimary,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: C.paper,
    borderRadius: 14,
    paddingVertical: 19,
    paddingHorizontal: 8,
    gap: 9,
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.line,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: "800",
    color: C.ink,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: C.muted,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  incomingCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: C.paper,
    borderRadius: 24,
    padding: 22,
    shadowColor: C.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  incomingHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  bellBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.warningBg,
    justifyContent: "center",
    alignItems: "center",
  },
  incomingTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: C.amber,
  },
  incomingDistance: {
    fontSize: 12,
    color: C.muted,
    fontWeight: "600",
  },
  countdownBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.errorBg,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: C.error,
  },
  countdownText: {
    fontSize: 13,
    fontWeight: "800",
    color: C.error,
  },
  conflictBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.errorBg,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  conflictText: {
    marginLeft: 8,
    fontSize: 13,
    fontWeight: "700",
    color: C.error,
  },
  orderDetailsBox: {
    backgroundColor: C.bg,
    borderRadius: 16,
    padding: 14,
    marginBottom: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: C.line,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  detailLabel: {
    fontSize: 12,
    color: C.muted,
    width: 100,
  },
  detailValueBold: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: C.ink,
    textAlign: "right",
  },
  detailPrice: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: C.green,
    textAlign: "right",
  },
  detailAddress: {
    flex: 1,
    fontSize: 12,
    color: C.ink,
    textAlign: "right",
  },
  detailNote: {
    flex: 1,
    fontSize: 12,
    color: C.amber,
    fontStyle: "italic",
    textAlign: "right",
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
  },
  declineBtn: {
    flex: 1,
    backgroundColor: C.input,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  declineText: {
    fontSize: 14,
    fontWeight: "700",
    color: C.muted,
  },
  acceptBtn: {
    flex: 2,
    backgroundColor: C.primary,
    height: 48,
    borderRadius: 14,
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
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  acceptText: {
    fontSize: 14,
    fontWeight: "800",
    color: C.onPrimary,
    letterSpacing: 0.5,
  },
});

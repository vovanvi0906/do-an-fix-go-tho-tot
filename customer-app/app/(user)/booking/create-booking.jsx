import BookingLocationPicker from "../../../src/features/booking/components/BookingLocationPicker";
import { validBookingCoordinates } from "../../../src/features/booking/services/bookingLocation";
import { radius, spacing, typography } from '../../../src/theme/tokens';
// sizefile-exception: Legacy booking screen exceeds line limit; edits scoped strictly to live price sync.
/** Booking form with app theme, contact defaults and a two-hour arrival window. */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Modal,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Switch,
  Keyboard,
} from 'react-native';
import { AppAlert as Alert } from '../../../src/components/feedback/appAlert';
import { SafeAreaView, useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../../src/features/auth';
import { catalogService } from '../../../src/services/api/catalogService';
import { useBooking } from '../../../src/features/booking/hooks/useBooking';
import { orderStorage } from '../../../src/services/storage/orderStorage';
import { orderService } from '../../../src/services/api/orderService';
import MatchingRadarView from '../../../src/features/booking/components/MatchingRadarView';
import WorkerFoundView from '../../../src/features/booking/components/WorkerFoundView';
import ArrivalTimePicker from '../../../src/features/booking/components/ArrivalTimePicker';
import BookingVoucher from '../../../src/features/booking/components/BookingVoucher';
import { createBookingStyles } from '../../../src/features/booking/components/bookingForm.styles';
import { formatArrivalWindow, scheduledArrivalDate,
} from '../../../src/features/booking/utils/arrivalWindow';
import { useAppTheme } from '../../../src/theme';
import { addressText, customerAddressService } from '../../../src/features/profile/services/customerAddressService';



// ─── Component: Cờ Việt Nam Vector ─────────────────────────────────────────
const VietnamFlag = ({ styles }) => (
  <View style={styles.flagBox}>
    <View style={styles.vnFlag}>
      <FontAwesome name="star" size={11} color="#FFEB3B" />
    </View>
    <Text style={styles.flagCode}>+84</Text>
  </View>
);

export default function BookingFlowScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createBookingStyles(colors), [colors]);
  const nameEdited = useRef(false);
  const phoneEdited = useRef(false);
  const addressEdited = useRef(false);
  const [completedOrdersUserId, setCompletedOrdersUserId] = useState(null);
  const canRequestPreviousWorker = !!user?.id && completedOrdersUserId === user.id;

  const isCustom = params.isCustomService === 'true' || params.categorySlug === 'dich-vu-khac';

  // ─── Form Fields State ───────────────────────────────────────────────────
  const [jobTitle, setJobTitle] = useState(
    isCustom ? params.serviceName || ''
      : params.serviceName || params.title || 'Sửa điện tại nhà',
  );
  // Không được bấm tick sẵn (mặc định false theo yêu cầu user)
  const [isFreeSurvey, setIsFreeSurvey] = useState(false);

  const [confirmedPin, setConfirmedPin] = useState(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [locationIssue, setLocationIssue] = useState('');
  const bookingScroll = useRef(null), addressOffset = useRef(0);
  const openPinPicker = () => { addressEdited.current = true; Keyboard.dismiss(); setLocationIssue(''); setPinOpen(true); };

  const [customerAddress, setCustomerAddress] = useState(
    params.address || '',
  );
  const [customerPhone, setCustomerPhone] = useState(
    user?.phone || user?.customerProfile?.phone || '',
  );
  const [customerName, setCustomerName] = useState(
    user?.fullName || user?.name || user?.customerProfile?.fullName || '',
  );
  const [noteText, setNoteText] = useState(
    params.note || ''
  );
  const [requestPreviousWorker, setRequestPreviousWorker] = useState(false);
  const [catalogContext, setCatalogContext] = useState(null);
  const [targetChoices, setTargetChoices] = useState([]);
  const [choosingTarget, setChoosingTarget] = useState(false);
  const [changingService, setChangingService] = useState(false);
  const [photoActionVisible, setPhotoActionVisible] = useState(false);

  useEffect(() => {
    let current = true;
    if (user?.id && !params.address && !addressEdited.current) {
      customerAddressService.getDefault().then((saved) => {
        if (!current || addressEdited.current || !saved) return;
        if (!validBookingCoordinates(saved.latitude, saved.longitude) || !addressText(saved)) return;
        setCustomerAddress(addressText(saved));
        setConfirmedPin({ lat: saved.latitude, lng: saved.longitude });
      }).catch(() => { /* The customer can still enter an address and select a pin. */ });
    }
    return () => { current = false; };
  }, [user?.id, params.address]);

  // ─── Chọn Ngày & Giờ (Lịch hẹn) ─────────────────────────────────────────
  const [isScheduled, setIsScheduled] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [arrivalStart, setArrivalStart] = useState(8 * 60);
  const selectedTimeSlot = formatArrivalWindow(arrivalStart);
  const [isTimePickerVisible, setIsTimePickerVisible] = useState(false);

  // Auth hydration may finish after the form mounts. Preserve contact edits.
  useEffect(() => {
    if (!nameEdited.current) setCustomerName(user?.fullName || user?.name || user?.customerProfile?.fullName || '',
      );
    if (!phoneEdited.current) setCustomerPhone(user?.phone || user?.customerProfile?.phone || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    setRequestPreviousWorker(false);
    if (user?.id) {
      // Filter on the server so older completed orders are found beyond page one.
      Promise.all(['COMPLETED', 'PAID'].map((status) => orderService.getMyOrders({ status, limit: 1 }),
        ),
      ).then((pages) => {
        const orders = pages.flatMap((page) => Array.isArray(page) ? page : page?.data || [],
          );
        if (active) setCompletedOrdersUserId(orders.some((order) => ['COMPLETED', 'PAID'].includes(order.status),
              ) ? user.id : null,
            );
      }).catch(() => { if (active) setCompletedOrdersUserId(null); });
    }
    return () => { active = false; };
  }, [user?.id]);

  // Tạo danh sách 7 ngày tới
  const upcomingDays = useMemo(() => {
    const days = [];
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const now = new Date();

    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const dayOfWeek = dayNames[d.getDay()];
      const dayOfMonth = d.getDate();
      const month = d.getMonth() + 1;
      const year = d.getFullYear();

      days.push({
        index: i,
        dayOfWeek,
        dayOfMonth,
        month,
        year,
        label: i === 0 ? `Hôm nay (${dayOfWeek}, ${dayOfMonth}/${month}/${year})` : `${dayOfWeek}, ngày ${dayOfMonth}/${month}/${year}`,
        dateString: `${dayOfMonth}-${month < 10 ? '0' + month : month}-${year}`,
      });
    }
    return days;
  }, []);

  // Cập nhật params khi navigation thay đổi
  useEffect(() => {
    if (params.serviceName) {
      setJobTitle(params.serviceName);
    } else if (isCustom) {
      setJobTitle('');
    }
    if (params.address) {
      setCustomerAddress(params.address);
    }
  }, [params.serviceName, params.address, isCustom]);

  useEffect(() => {
    setConfirmedPin(null);
  }, [params.address, user?.id]);

  // ─── Booking Hook (Quản lý Order, Radar, Sockets) ─────────────────────────
  const {
    services,
    selectedService,
    setSelectedService,
    evidencePhotos,
    scheduleType,
    setScheduleType,
    urgency,
    setUrgency,
    pickPhoto,
    takePhoto,
    removePhoto,
    matchingStatus,
    orderId,
    remainingSeconds,
    assignedWorker,
    isSubmitting,
    errorMessage,
    setErrorMessage,
    setVoucherCode,
    submitOrder,
    cancelMatching,
    resetMatching,
  } = useBooking(null, catalogContext || params);

  useEffect(() => {
    if (matchingStatus === 'FOUND' && orderId && assignedWorker) {
      router.replace(`/(user)/order/${orderId}`);
    }
  }, [matchingStatus, orderId, assignedWorker, router]);

  // ─── Xử lý gửi đơn đặt lịch ─────────────────────────────────────────────
  const handleBookingSubmit = async () => {
    if (!jobTitle.trim()) {
      Alert.alert(
        'Thông báo',
        isCustom
          ? 'Vui lòng nhập tiêu đề dịch vụ bạn muốn đặt (Ví dụ: Chơi với mèo)'
          : 'Vui lòng nhập nội dung công việc cần thợ làm',
      );
      return;
    }
    if (!customerAddress.trim() || !confirmedPin) {
      Keyboard.dismiss();
      setLocationIssue(!customerAddress.trim() ? 'Chọn điểm nhận thợ và nhập số nhà, tên đường trước khi đặt lịch.' : 'Địa chỉ chưa có ghim xác nhận. Chọn đúng điểm để thợ tìm đến bạn.');
      bookingScroll.current?.scrollTo({ y: Math.max(0, addressOffset.current - 16), animated: true });
      return;
    }
    if (!customerPhone.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập số điện thoại liên hệ');
      return;
    }
    if (!customerName.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập họ và tên');
      return;
    }

    const isUrgent = !isScheduled;
    const selectedDay = isScheduled ? upcomingDays[selectedDayIndex] : null;
    const scheduleDisplay = isUrgent
      ? 'Cần thợ gấp'
      : `${selectedDay.dateString} (${selectedTimeSlot})`;

    let scheduledAt = null;
    if (!isUrgent) {
      try { scheduledAt = scheduledArrivalDate(selectedDay, arrivalStart,
        ).toISOString(); }
      catch (error) { Alert.alert('Lịch hẹn không hợp lệ', error.message); return; }
    }
    const bookingNote = [noteText.trim(), !isUrgent ? `Khung giờ thợ đến: ${scheduleDisplay} (+2 tiếng từ giờ bắt đầu).` : '',
    ].filter(Boolean).join('\n');

    // Tạo mã đơn hàng dạng #260924110841
    const today = new Date();
    const datePart = today.toISOString().slice(2, 10).replace(/-/g, '');
    const randPart = Math.floor(100000 + Math.random() * 900000);
    const generatedOrderCode = `#${datePart}${randPart}`;
    const newOrderId = `ord-${Date.now()}`;

    // Xử lý đơn dịch vụ theo yêu cầu riêng (Dịch vụ khác - Chờ Admin duyệt)
    if (isCustom) {
      const orderData = {
        id: newOrderId,
        orderCode: generatedOrderCode,
        title: jobTitle.trim(),
        serviceName: jobTitle.trim(),
        categoryName: 'Dịch vụ khác',
        categorySlug: 'dich-vu-khac',
        isCustomService: true,
        addressText: customerAddress,
        customerName,
        customerPhone,
        note: bookingNote,
        isFreeSurvey,
        requestPreviousWorker: canRequestPreviousWorker && requestPreviousWorker,
        scheduledAt: scheduleDisplay,
        isUrgent,
        status: 'AWAITING_CONFIRM', // Chờ Admin xác nhận
        price: params.basePrice != null && params.basePrice !== '' ? Number(params.basePrice) : 0,
        createdAt: new Date().toISOString(),
        submittedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
      };

      console.log('🚀 [BookingService] Tạo đơn Dịch vụ khác (Chờ Admin xác nhận):', orderData,
      );
      await orderStorage.saveOrder(orderData);

      Alert.alert(
        'Đã gửi yêu cầu dịch vụ!',
        `Yêu cầu "${jobTitle.trim()}" của bạn đang ở trạng thái CHỜ XÁC NHẬN.\n\nAdmin sẽ xem xét và phản hồi trong tối đa 20 phút. Nếu quá thời gian này hoặc không có thợ phù hợp, hệ thống sẽ tự động chuyển trạng thái lỗi.`,
        [
          {
            text: 'Xem chi tiết đơn',
            onPress: () =>
              router.replace({
                pathname: '/(user)/order/[id]',
                params: {
                  id: newOrderId,
                  orderCode: generatedOrderCode,
                  title: jobTitle.trim(),
                  serviceName: jobTitle.trim(),
                  addressText: customerAddress,
                  scheduledAt: scheduleDisplay,
                  price: String(params.basePrice != null && params.basePrice !== '' ? Number(params.basePrice) : 0,
                  ),
                  status: 'AWAITING_CONFIRM',
                  isCustomService: 'true',
                  createdAt: new Date().toISOString(),
                  note: bookingNote,
                },
              }),
          },
          {
            text: 'Mục Đơn hàng',
            onPress: () => router.replace('/(user)/(tabs)/orders'),
          },
        ],
      );
      return;
    }

    // Đơn dịch vụ tiêu chuẩn trong hệ thống
    const orderData = {
      id: newOrderId,
      orderCode: generatedOrderCode,
      title: jobTitle,
      serviceName: jobTitle,
      serviceId: params.serviceId || null,
      categoryId: params.categoryId || null,
      categoryName: params.categoryName || null,
      targetId: params.targetId || null,
      targetName: params.targetName || null,
      addressText: customerAddress,
      customerName,
      customerPhone,
      note: bookingNote,
      isFreeSurvey,
      requestPreviousWorker: canRequestPreviousWorker && requestPreviousWorker,
      scheduledAt: scheduleDisplay,
      isUrgent,
      status: isUrgent ? 'SEARCHING_WORKER' : 'MATCHED',
      price:
        selectedService?.basePrice != null
          ? Number(selectedService.basePrice)
          : params.price != null && params.price !== ''
            ? Number(params.price)
            : params.basePrice != null && params.basePrice !== ''
              ? Number(params.basePrice)
              : 0,
      imageUrl: params.imageUrl || null,
      aiConfidence: params.confidence ? Number(params.confidence) : null,
      createdAt: new Date().toISOString(),
    };

    console.log('🚀 [BookingService] Tạo đơn hàng mới:', orderData);

    const result = await submitOrder({
      scheduleType: isUrgent ? 'INSTANT' : 'SCHEDULED', scheduledAt,
      addressText: customerAddress, note: bookingNote,
      lat: confirmedPin.lat,
      lng: confirmedPin.lng,
      imageUrl: params.imageUrl || undefined,
      aiConfidence: params.confidence ? Number(params.confidence) : undefined,
      aiSuggestedCategoryId: params.confidence ? params.categoryId : undefined,
    });
    if (!result) return;
    // Chỉ cache đơn đã được backend xác nhận, dùng ID và trạng thái thật.
    const cachedOrder = (await orderStorage.getLocalOrders()).find((order) => order.id === result.orderId,
    );
    await orderStorage.saveOrder({
      ...orderData, ...result, id: result.orderId,
      status: result.status, price: Math.max(0, Number(result.finalPrice ?? result.estimatedPrice ?? orderData.price) - Number(result.voucherDiscount || 0),
      ),
      ...(cachedOrder?.assignedWorker ? cachedOrder : {}),
    });
  };

  // ─── 1. TRẠNG THÁI: QUÉT TÌM THỢ (RADAR MATCHING) ────────────────────────
  if (matchingStatus === 'SEARCHING') {
    return (
      <SafeAreaView nativeID="booking-radar-matching-screen" style={styles.fullScreen} edges={['top']}>
        <MatchingRadarView
          remainingSeconds={remainingSeconds}
          serviceName={jobTitle}
          address={customerAddress}
          onCancel={cancelMatching}
        />
      </SafeAreaView>
    );
  }

  // ─── 2. TRẠNG THÁI: ĐÃ TÌM THẤY THỢ ──────────────────────────────────────
  if (matchingStatus === 'FOUND' && assignedWorker) {
    return (
      <SafeAreaView nativeID="booking-worker-found-screen" style={styles.fullScreen} edges={['top']}>
        <WorkerFoundView
          worker={assignedWorker}
          onTrackOrder={() => {
            resetMatching();
            router.replace(`/(user)/order/${orderId}`);
          }}
        />
      </SafeAreaView>
    );
  }

  // ─── 3. TRẠNG THÁI: HẾT THỜI GIAN QUÉT (TIMEOUT) ─────────────────────────
  if (matchingStatus === 'TIMEOUT') {
    return (
      <SafeAreaView nativeID="booking-timeout-screen" style={styles.fullScreen} edges={['top']}>
        <View nativeID="booking-timeout-card" style={styles.timeoutContainer}>
          <View style={styles.timeoutIcon}>
            <Ionicons name="time-outline" size={40} color={colors.primary} />
          </View>
          <Text style={styles.timeoutTitle}>Chưa tìm được thợ phù hợp</Text>
          <Text style={styles.timeoutSub}>
            Chưa có thợ nhận đơn. Bạn có thể thử lại hoặc theo dõi trạng thái
            trong mục Đơn hàng.
          </Text>
          <TouchableOpacity
            nativeID="btn-retry-matching"
            style={styles.retryBtn}
            onPress={resetMatching}
            activeOpacity={0.85}
          >
            <Text style={styles.retryBtnText}>Quét lại tìm thợ</Text>
          </TouchableOpacity>
          <TouchableOpacity
            nativeID="btn-view-orders-timeout"
            style={styles.backLinkBtn}
            onPress={() => {
              resetMatching();
              router.replace('/(user)/(tabs)/orders');
            }}
          >
            <Text style={styles.backLinkText}>Xem trong mục Đơn hàng</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ─── 4. FORM CHÍNH: ĐẶT LỊCH NHANH CHÓNG (TÔNG XANH DƯƠNG FIXGO) ─────────
  return (
    <SafeAreaView nativeID="booking-flow-container" style={styles.fullScreen} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header với Gradient Xanh Dương FixGo (#E0F2FE -> #FFFFFF) */}
        <LinearGradient
          nativeID="booking-header-gradient"
          colors={[colors.primaryLight, colors.bg, colors.bg]}
          style={styles.headerGradient}
        >
          <View style={styles.headerRow}>
            <TouchableOpacity
              nativeID="btn-back-booking"
              onPress={() => router.back()}
              style={styles.backBtn}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={24} color={colors.primary} />
            </TouchableOpacity>

            <Text style={styles.headerTitle}>Đặt lịch nhanh chóng</Text>

            <View style={{ width: 40 }} />
          </View>
        </LinearGradient>

        <ScrollView
          ref={bookingScroll}
          nativeID="booking-form-scroll"
          style={styles.formScrollView}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 96 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Thông báo lỗi nếu có */}
          {errorMessage ? (
            <TouchableOpacity
              nativeID="booking-error-box"
              style={styles.errorBox}
              onPress={() => setErrorMessage('')}
              activeOpacity={0.85}
            >
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </TouchableOpacity>
          ) : null}

          {/* Thông báo hướng dẫn nếu là Dịch vụ theo yêu cầu riêng */}
          {isCustom && (
            <View nativeID="booking-custom-notice-card" style={styles.customNoticeCard}>
              <View style={styles.customNoticeIcon}>
                <Ionicons name="sparkles" size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.customNoticeTitle}>
                  Dịch vụ theo yêu cầu riêng
                </Text>
                <Text style={styles.customNoticeSub}>
                  Dịch vụ này chưa có trong hệ thống. Quý khách vui lòng nhập rõ
                  tiêu đề dịch vụ muốn đặt (VD: Chơi với mèo, Chăm thú cưng...).
                  Đơn sẽ ở trạng thái Chờ xác nhận (tối đa 20 phút) để Admin
                  duyệt thợ phù hợp.
                </Text>
              </View>
            </View>
          )}

          {!isCustom && (
            <TouchableOpacity onPress={async () => {
              try {
                setTargetChoices(await catalogService.getTargets());
                setChoosingTarget((value) => !value);
              } catch (error) { setErrorMessage(error.message); }
            }}>
              <Text style={{ color: colors.primary, fontWeight: '600', paddingVertical: spacing.sm,
                }}>
                Chọn danh mục / đối tượng khác
              </Text>
            </TouchableOpacity>
          )}
          {choosingTarget && targetChoices.map((target) => (
            <TouchableOpacity key={target.id} style={styles.inputCard} onPress={() => {
              setSelectedService(null);
              setCatalogContext({ categoryId: target.categoryId, targetId: target.id,
                  });
              setChoosingTarget(false);
              setChangingService(true);
            }}>
                <Text style={{ color: colors.textDark }}>
                  {target.category?.name} › {target.name}
                </Text>
              </TouchableOpacity>
          ))}
          {!isCustom && selectedService && (
            <TouchableOpacity onPress={() => setChangingService((value) => !value)}>
              <Text style={{ color: colors.primary, fontWeight: '600', paddingVertical: spacing.sm,
                }}>
                Thay đổi dịch vụ ({selectedService.name})
              </Text>
            </TouchableOpacity>
          )}
          {!isCustom && (!selectedService || changingService) && (
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Chọn dịch vụ</Text>
              {services.map((service) => (
                <TouchableOpacity key={service.id} style={styles.inputCard} onPress={() => { setSelectedService(service); setJobTitle(service.name); setChangingService(false); }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
                    }}>
                    <Text style={{ color: colors.textDark, flex: 1 }}>
                      {selectedService?.id === service.id ? '✓ ' : ''}
                      {service.name}
                    </Text>
                    <Text style={{ color: colors.primary, fontWeight: '600', fontSize: typography.caption.fontSize,
                      }}>
                      {service.basePrice != null ? `${Number(service.basePrice).toLocaleString('vi-VN')}đ${service.unit ? ` / ${service.unit}` : ''}` : 'Báo giá'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
              {services.length === 0 && (
                <Text style={{ color: colors.textSub }}>
                  Chưa tải được dịch vụ. Vui lòng thử lại.
                </Text>
              )}
            </View>
          )}
          {/* ── Breadcrumb Danh mục > Đối tượng ── */}
          {(selectedService?.category?.name || params.categoryName || params.targetName) && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.primaryLight, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.control, marginBottom: spacing.md, gap: spacing.xs,
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flex: 1,
                }}>
                <Ionicons name="layers-outline" size={16} color={colors.primary} />
                <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: colors.primary,
                  }}>
                  {selectedService?.category?.name || params.categoryName || ''}{" "}
                  › {selectedService?.target?.name || params.targetName || ''}
                </Text>
              </View>
              {!isCustom && selectedService?.basePrice != null && (
                <Text style={{ fontSize: typography.caption.fontSize, fontWeight: '700', color: colors.primary,
                  }}>
                  {Number(selectedService.basePrice).toLocaleString('vi-VN')}đ
                  {selectedService.unit ? `/${selectedService.unit}` : ''}
                </Text>
              )}
            </View>
          )}

          {/* ── 1. Nội dung / Tiêu đề công việc * ─────────────────────── */}
          <View nativeID="booking-field-job-title" style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              {isCustom ? 'Tiêu đề dịch vụ bạn muốn đặt' : 'Nội dung công việc'}{' '}
              <Text style={styles.asterisk}>*</Text>
            </Text>
            <View style={[styles.inputCard, isCustom && styles.inputCardCustom]}>
              <TextInput
                nativeID="input-booking-job-title"
                style={styles.textInput}
                value={jobTitle}
                onChangeText={setJobTitle}
                placeholder={
                  isCustom
                    ? 'VD: Chơi với mèo, Chăm sóc cây cảnh, Dọn kho...'
                    : 'Nhập nội dung công việc...'
                }
                placeholderTextColor={colors.textMuted}
                autoFocus={isCustom}
              />
            </View>

            {/* Checkbox: KHÔNG tick sẵn theo yêu cầu */}
            <TouchableOpacity
              nativeID="checkbox-free-survey"
              style={styles.checkboxRow}
              onPress={() => setIsFreeSurvey(!isFreeSurvey)}
              activeOpacity={0.7}
            >
              <View style={[styles.checkboxBox, isFreeSurvey && styles.checkboxBoxChecked,
                ]}>
                {isFreeSurvey && (
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                )}
              </View>
              <Text style={styles.checkboxLabel}>
                Khảo sát tư vấn tận nơi, báo giá trước miễn phí
              </Text>
            </TouchableOpacity>
          </View>

          {/* ── 2. Địa chỉ * ─────────────────────────────────────────── */}
          <View nativeID="booking-field-address" onLayout={event => { addressOffset.current = event.nativeEvent.layout.y; }} style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              Địa chỉ <Text style={styles.asterisk}>*</Text>
            </Text>
            <View style={styles.inputCardWithAction}>
              <TextInput
                nativeID="input-booking-address"
                style={styles.textInputFlex}
                value={customerAddress}
                onChangeText={(value) => {
                  addressEdited.current = true;
                  setCustomerAddress(value);
                  setConfirmedPin(null);
                }}
                placeholder="Nhập địa chỉ nhà của bạn..."
                placeholderTextColor={colors.textMuted}
              />
              <TouchableOpacity
                nativeID="btn-booking-detect-address"
                style={styles.inputRightAction}
                activeOpacity={0.7}
                onPress={openPinPicker}
              >
                <Ionicons name="location-outline" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            onPress={openPinPicker}
            style={[styles.inputRightAction, { marginBottom: 16 }]}
          >
            <Text
              style={{
                color: confirmedPin ? colors.success : colors.primary,
                fontWeight: "600",
              }}
            >
              {confirmedPin
                ? "✓ Đã xác nhận điểm nhận thợ · Đổi vị trí"
                : "Chọn và xác nhận điểm nhận thợ trên bản đồ"}
            </Text>
          </TouchableOpacity>
          {!!locationIssue && <View nativeID="booking-location-notice" style={{ backgroundColor: colors.warningBg, borderRadius: radius.control, padding: spacing.md, marginBottom: spacing.md, gap: spacing.sm }}>
            <Text accessibilityLiveRegion="polite" style={{ color: colors.warning, fontSize: typography.caption.fontSize, lineHeight: typography.caption.lineHeight }}>{locationIssue}</Text>
            <TouchableOpacity accessibilityRole="button" onPress={openPinPicker} style={{ minHeight: 48, justifyContent: 'center' }}><Text style={{ color: colors.primary, fontWeight: '600' }}>Chọn vị trí nhận thợ</Text></TouchableOpacity>
          </View>}
          <BookingLocationPicker
            visible={pinOpen}
            address={customerAddress}
            initial={
              confirmedPin ||
              (validBookingCoordinates(
                Number(params.lat),
                Number(params.lng),
              ) &&
              params.lat != null &&
              params.lng != null
                ? { lat: Number(params.lat), lng: Number(params.lng) }
                : null)
            }
            onClose={() => setPinOpen(false)}
            onConfirm={(point) => {
              addressEdited.current = true;
              if (point.addressText) setCustomerAddress(point.addressText);
              setConfirmedPin(point);
              setLocationIssue('');
              setPinOpen(false);
            }}
          />

          {/* ── 3. Số điện thoại * ────────────────────────────────────── */}
          <View nativeID="booking-field-phone" style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              Số điện thoại <Text style={styles.asterisk}>*</Text>
            </Text>
            <View style={styles.phoneRow}>
              {/* Box cờ Việt Nam +84 */}
              <View style={styles.flagContainer}>
                <VietnamFlag styles={styles} />
              </View>

              {/* Ô nhập số điện thoại */}
              <View style={styles.phoneInputContainer}>
                <TextInput
                  nativeID="input-booking-phone"
                  style={styles.textInput}
                  value={customerPhone}
                  onChangeText={(text) => { phoneEdited.current = true; setCustomerPhone(text); }}
                  placeholder="09xx xxx xxx"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          </View>

          {/* ── 4. Họ và tên * ───────────────────────────────────────── */}
          <View nativeID="booking-field-customer-name" style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              Họ và tên <Text style={styles.asterisk}>*</Text>
            </Text>
            <View style={styles.inputCard}>
              <TextInput
                nativeID="input-booking-customer-name"
                style={styles.textInput}
                value={customerName}
                onChangeText={(text) => { nameEdited.current = true; setCustomerName(text); }}
                placeholder="Nhập họ và tên..."
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          {!isCustom && (
            <BookingVoucher serviceId={selectedService?.id || params.serviceId}
            basePrice={selectedService?.basePrice} initialCode={params.voucherCode} onCodeChange={setVoucherCode} />
          )}

          {/* ── 5. Ghi chú ───────────────────────────────────────────── */}
          <View nativeID="booking-field-note" style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              Hiện trạng & ghi chú (không bắt buộc)
            </Text>
            <View style={[styles.inputCard, styles.textareaCard]}>
              <TextInput
                nativeID="input-booking-note"
                style={styles.textareaInput}
                value={noteText}
                onChangeText={setNoteText}
                placeholder="Mô tả tình trạng thiết bị, dấu hiệu hỏng hoặc lưu ý cho thợ..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
            {/* Gợi ý bên dưới */}
            <View style={styles.hintContainer}>
              <Text style={styles.hintTitle}>Gợi ý:</Text>
              <Text style={styles.hintLine}>
                - Nhập thêm địa chỉ, số căn hộ, tháp chung cư,...
              </Text>
              <Text style={styles.hintLine}>
                - Nhập thêm tình trạng thiết bị cần sửa, mang thang cao,...
              </Text>
            </View>
          </View>

          {/* ── 6. Card toggle: Yêu cầu thợ cũ ──────────────────────── */}
          {canRequestPreviousWorker && (
            <View nativeID="booking-toggle-previous-worker" style={styles.toggleWorkerCard}>
              <View style={styles.userIconCircle}>
                <Ionicons name="person-outline" size={20} color={colors.primary} />
              </View>
              <View style={styles.toggleWorkerInfo}>
                <Text style={styles.toggleWorkerTitle}>Yêu cầu thợ cũ</Text>
                <Text style={styles.toggleWorkerSub}>
                  Chọn thợ đã từng phục vụ trước đây
                </Text>
              </View>
              <Switch
              value={requestPreviousWorker}
              onValueChange={setRequestPreviousWorker}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={requestPreviousWorker ? colors.primaryDeep : '#FFFFFF'}
            />
            </View>
          )}

          {/* ── 7. Chọn ngày & giờ (Ảnh 2 - Tông Xanh Dương FixGo) ────── */}
          <View nativeID="booking-schedule-section" style={styles.scheduleSection}>
            <View style={styles.scheduleHeaderRow}>
              <Text style={styles.scheduleTitle}>Thời gian</Text>
            </View>

            <View accessibilityRole="radiogroup" accessibilityLabel="Thời gian đặt lịch" style={styles.timeModeRow}>
              {[
                { scheduled: false, label: 'Cần thợ ngay', icon: 'flash-outline',
                },
                { scheduled: true, label: 'Đặt thời gian', icon: 'calendar-outline',
                },
              ].map((option) => {
                const selected = isScheduled === option.scheduled;
                return (
                  <TouchableOpacity
                  key={option.label}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => { setIsScheduled(option.scheduled); setIsTimePickerVisible(false); }}
                  activeOpacity={0.8}
                  style={[styles.timeModeButton, selected && styles.timeModeButtonActive,
                    ]}
                >
                    <Ionicons name={option.icon} size={18} color={selected ? colors.primary : colors.textSub} />
                    <Text style={[styles.timeModeLabel, selected && styles.timeModeLabelActive,
                      ]}>
                      {option.label}
                    </Text>
                    <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={selected ? colors.primary : colors.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </View>

            {isScheduled ? (
              <View nativeID="booking-scheduled-fields">
                {/* Dải chọn 7 ngày dạng thẻ Pills */}
                <ScrollView
              nativeID="booking-schedule-days-scroll"
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.daysScroll}
              contentContainerStyle={styles.daysScrollContent}
            >
                  {upcomingDays.map((day) => {
                const isSelected = selectedDayIndex === day.index;
                return (
                  <TouchableOpacity
                    key={day.index}
                    nativeID={`booking-day-pill-${day.dayOfWeek}-${day.dayOfMonth}`}
                    style={[
                      styles.dayPill,
                      isSelected && styles.dayPillActive,
                    ]}
                    onPress={() => setSelectedDayIndex(day.index)}
                    activeOpacity={0.8}
                  >
                        <Text style={[styles.dayPillWeek, isSelected && styles.dayPillWeekActive,
                          ]}>
                          {day.dayOfWeek}
                        </Text>
                        <Text style={[styles.dayPillNum, isSelected && styles.dayPillNumActive,
                          ]}>
                          {day.dayOfMonth}
                        </Text>
                        <Text style={[styles.dayPillMonth, isSelected && styles.dayPillMonthActive,
                          ]}>
                          Tháng {day.month}
                        </Text>
                      </TouchableOpacity>
                );
              })}
                </ScrollView>

                {/* Dòng tóm tắt ngày */}
                <View nativeID="booking-schedule-summary-card" style={styles.scheduleDisplayCard}>
                  <Ionicons name="calendar-outline" size={18} color={colors.primary} style={{ marginRight: spacing.sm }} />
                  <Text style={styles.scheduleDisplayText}>
                    {upcomingDays[selectedDayIndex].label}
                  </Text>
                </View>

                {/* Khung chọn giờ dropdown - Chỉ hiện khi đã chọn ngày */}
                {isScheduled && (
              <TouchableOpacity
                nativeID="booking-time-dropdown-btn"
                style={styles.timeDropdownCard}
                onPress={() => setIsTimePickerVisible(true)}
                activeOpacity={0.8}
              >
                    <View style={styles.timeDropdownLeft}>
                      <Ionicons name="time-outline" size={18} color={colors.primary} style={{ marginRight: spacing.sm }} />
                      <Text style={styles.timeDropdownLabel}>Thợ đến:</Text>
                      <Text style={styles.timeDropdownValue}>
                        {selectedTimeSlot}
                      </Text>
                    </View>
                    <Ionicons name="chevron-down" size={16} color={colors.textSub} />
                  </TouchableOpacity>
            )}

                {isScheduled && (
                  <Text style={styles.urgentHint}>
                    Khung giờ thợ đến = giờ bạn chọn + 2 tiếng.
                  </Text>
                )}
              </View>
            ) : (
              <Text style={styles.urgentHint}>
                Tìm thợ phù hợp ngay sau khi đặt lịch.
              </Text>
            )}
          </View>

          {/* ── 8. Ảnh chụp sự cố (Tùy chọn) ─────────────────────────── */}
          <View nativeID="booking-field-photos" style={styles.fieldGroup}>
            <View style={styles.labelWithSubRow}>
              <Text style={styles.fieldLabel}>Ảnh sự cố (Tùy chọn)</Text>
              <Text style={styles.fieldSubLabel}>Tối đa 5 ảnh</Text>
            </View>

            <ScrollView
              nativeID="booking-photos-scroll"
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.photoScroll}
            >
              {evidencePhotos.map((uri, index) => (
                <View key={index} nativeID={`booking-photo-thumb-${index}`} style={styles.photoThumb}>
                  <Image source={{ uri }} style={styles.photoImage} />
                  <TouchableOpacity
                    nativeID={`btn-remove-photo-${index}`}
                    style={styles.photoRemoveBtn}
                    onPress={() => removePhoto(index)}
                  >
                    <Ionicons name="close" size={13} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}

              {evidencePhotos.length < 5 && (
                <TouchableOpacity
                  nativeID="btn-booking-add-photo"
                  style={styles.photoAddBtn}
                  onPress={() => setPhotoActionVisible(true)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="camera-outline" size={22} color={colors.primary} />
                  <Text style={styles.photoAddText}>Thêm ảnh</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>

          {/* Đệm đáy để không bị đè bởi nút bấm cố định */}
          <View style={{ height: spacing.lg }} />
        </ScrollView>

        {/* ── 9. Nút "Đặt lịch ngay" Tông XANH DƯƠNG (Bottom Sticky) ── */}
        <View nativeID="booking-bottom-bar" style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, spacing.lg) },
          ]}>
          <TouchableOpacity
            nativeID="btn-confirm-booking"
            style={[styles.submitOrderBtn, isSubmitting && styles.submitBtnDisabled,
            ]}
            onPress={handleBookingSubmit}
            disabled={isSubmitting}
            activeOpacity={0.88}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitOrderBtnText}>Đặt lịch ngay</Text>
            )}
          </TouchableOpacity>
        </View>

        <ArrivalTimePicker visible={isTimePickerVisible} value={arrivalStart} onClose={() => setIsTimePickerVisible(false)} onConfirm={(minutes) => { setArrivalStart(minutes); setIsTimePickerVisible(false); }} />

        {/* ── Modal chụp ảnh / chọn ảnh ────────────────────────────── */}
        <Modal
          visible={photoActionVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setPhotoActionVisible(false)}
        >
          <TouchableOpacity
            nativeID="modal-photo-action-overlay"
            style={styles.actionSheetOverlay}
            activeOpacity={1}
            onPress={() => setPhotoActionVisible(false)}
          >
            <View nativeID="modal-booking-photo-picker" style={styles.actionSheet}>
              <Text style={styles.actionSheetTitle}>
                Ảnh chụp hiện trường sự cố
              </Text>
              <TouchableOpacity
                nativeID="btn-booking-photo-camera"
                style={styles.actionSheetBtn}
                onPress={() => {
                  setPhotoActionVisible(false);
                  takePhoto();
                }}
              >
                <Ionicons name="camera" size={20} color={colors.primary} />
                <Text style={styles.actionSheetBtnText}>Chụp ảnh mới</Text>
              </TouchableOpacity>
              <TouchableOpacity
                nativeID="btn-booking-photo-gallery"
                style={styles.actionSheetBtn}
                onPress={() => {
                  setPhotoActionVisible(false);
                  pickPhoto();
                }}
              >
                <Ionicons name="images" size={20} color={colors.primary} />
                <Text style={styles.actionSheetBtnText}>
                  Chọn ảnh từ thư viện
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// sizefile-exception: Legacy booking hook exceeds line limit; edits scoped strictly to realtime service price sync.
/**
 * useBooking — Custom hook for BookingFlowScreen
 * Manages form state, photo picking, order submission, and matching state
 * Logging prefix: 🚀 [BookingService], 📡 [SocketService]
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { AppState } from 'react-native';
import { resolveBookingLocation, validBookingCoordinates } from '../services/bookingLocation';
import { orderStorage } from '../../../services/storage/orderStorage';
import * as ImagePicker from 'expo-image-picker';
import { socketService } from '../../../services/socket/socketService';
import { apiClient } from '../../../services/api/apiClient';
import { bookingService } from '../services/bookingService';
import { orderService } from '../../../services/api/orderService';

const MATCHING_TIMEOUT_SECONDS = 24 * 60 * 60;


export function useBooking(initialService = null, context = {}) {
  // ─── Services list ─────────────────────────────────────────────────
  const [services, setServices] = useState([]);
  const [selectedService, setSelectedService] = useState(
    initialService || null
  );

  // ─── Form fields ──────────────────────────────────────────────────
  const [address, setAddress] = useState(
    context.address || ''
  );
  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);
  const [note, setNote] = useState('');
  const [evidencePhotos, setEvidencePhotos] = useState([]);
  const [scheduleType, setScheduleType] = useState('INSTANT');
  const [scheduledDate, setScheduledDate] = useState(new Date());
  const [urgency, setUrgency] = useState('NORMAL');
  const [proposedPrice, setProposedPrice] = useState('');
  const [voucherCode, setVoucherCode] = useState('');

  // ─── Matching state ───────────────────────────────────────────────
  const [matchingStatus, setMatchingStatus] = useState('IDLE');
  const [orderId, setOrderId] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(MATCHING_TIMEOUT_SECONDS);
  const [assignedWorker, setAssignedWorker] = useState(null);

  // ─── UI state ─────────────────────────────────────────────────────
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Refs
  const countdownRef = useRef(null);
  const deadlineRef = useRef(null);
  const syncMatchingRef = useRef(null);
  const locationRequest = useRef(null);
  const submitLock = useRef(false);
  const getBookingLocation = useCallback(() => {
    if (!locationRequest.current) {
      locationRequest.current = resolveBookingLocation().finally(() => {
        locationRequest.current = null;
      });
    }
    return locationRequest.current;
  }, []);
  const matchingStatusRef = useRef(matchingStatus);
  matchingStatusRef.current = matchingStatus;

  // Resolve the selected ID first; never fabricate price/unit from route defaults.
  const { serviceId, categoryId, targetId } = context;
  const initialServiceRef = useRef(initialService);
  initialServiceRef.current = initialService;
  const selectedIdRef = useRef(initialService?.id || serviceId || null);
  selectedIdRef.current = selectedService?.id || serviceId || null;

  const loadCatalogContext = useCallback(async (preferredServiceId) => {
    try {
      let selected = initialServiceRef.current;
      if (preferredServiceId) {
        selected = await apiClient.get(`/services/${encodeURIComponent(preferredServiceId)}`);
      }
      const category = selected?.categoryId || categoryId;
      const target = selected?.targetId || targetId;
      const fetched = category || target
        ? await bookingService.getAvailableServices(category, target)
        : [];
      setServices(fetched);
      if (selected) setSelectedService(selected);
    } catch (error) {
      setSelectedService(null);
      setServices([]);
      setErrorMessage(error.message);
    }
  }, [categoryId, targetId]);

  useEffect(() => {
    void loadCatalogContext(serviceId);
  }, [serviceId, loadCatalogContext]);

  const loadCatalogContextRef = useRef(null);
  loadCatalogContextRef.current = () => {
    if (matchingStatusRef.current === 'IDLE') {
      void loadCatalogContext(selectedIdRef.current);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const position = await getBookingLocation();
        if (active) { setLat(position.lat); setLng(position.lng); }
      } catch (error) { console.warn('Không lấy được GPS đặt đơn:', error.message); }
    })();
    return () => { active = false; };
  }, [getBookingLocation]);

  const orderIdRef = useRef(null);
  // ─── Socket listeners ─────────────────────────────────────────────
  useEffect(() => {
    socketService.connect();

    let disposed = false;
    let pendingSync = null;
    const isCurrent = (id) => !disposed && id === orderIdRef.current &&
      ['SEARCHING', 'TIMEOUT'].includes(matchingStatusRef.current);

    const handleOrderAccepted = (data) => {
      if (!data?.worker || !isCurrent(data.orderId)) return;
      matchingStatusRef.current = 'FOUND';
      clearInterval(countdownRef.current);
      const worker = data.worker;
      setAssignedWorker(worker);
      setMatchingStatus('FOUND');
      // Cache failure must not prevent navigation to the accepted order.
      void (async () => {
        const orders = await orderStorage.getLocalOrders();
        const cached = orders.find((order) => order.id === data.orderId) || { id: data.orderId };
        await orderStorage.saveOrder({ ...cached, status: 'MATCHED', worker, assignedWorker: worker });
      })().catch(error => console.warn('Không lưu được thợ đã nhận đơn:', error.message));
    };

    const updateCountdown = () => {
      if (matchingStatusRef.current !== 'SEARCHING' || !deadlineRef.current) return;
      // Android may suspend JS timers in the background. Count elapsed wall time,
      // never the number of interval callbacks delivered by the OS.
      const seconds = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setRemainingSeconds(seconds);
      return seconds;
    };

    const syncMatching = async () => {
      const id = orderIdRef.current;
      if (!id || !isCurrent(id) || pendingSync?.orderId === id) return;
      const request = { orderId: id };
      pendingSync = request;
      try {
        const order = await orderService.getOrderById(id);
        // A late response cannot override cancellation, a match or a newer order.
        if (!isCurrent(id) || pendingSync !== request) return;
        if (order.matchingExpiresAt && Number.isFinite(Date.parse(order.matchingExpiresAt))) {
          deadlineRef.current = Date.parse(order.matchingExpiresAt);
          updateCountdown();
        }
        if (order.worker && !['CANCELLED', 'EXPIRED'].includes(order.status)) {
          handleOrderAccepted({ orderId: id, worker: order.worker });
        } else if (['CANCELLED', 'EXPIRED'].includes(order.status)) {
          clearInterval(countdownRef.current);
          matchingStatusRef.current = order.status === 'CANCELLED' && !order.cancellationReason?.startsWith('Hết thời hạn tìm thợ') ? 'CANCELLED' : 'TIMEOUT';
          setMatchingStatus(matchingStatusRef.current);
        } else if (['SEARCHING', 'SEARCHING_WORKER'].includes(order.status) && updateCountdown() === 0) {
          // Read the server first: an acceptance event may have been missed while
          // the app was suspended. This UI timeout does not cancel server matching.
          clearInterval(countdownRef.current);
          matchingStatusRef.current = 'TIMEOUT';
          setMatchingStatus('TIMEOUT');
        }
      } catch (error) {
        // Keep the order and deadline during a temporary loss of connectivity.
        console.warn('Chưa đồng bộ được kết quả tìm thợ:', error.message);
      } finally {
        if (pendingSync === request) pendingSync = null;
      }
    };
    syncMatchingRef.current = syncMatching;

    const handleOrderTimeout = (data) => {
      if (data?.orderId === orderIdRef.current) void syncMatching();
    };
    const handleStatus = (data) => {
      if (data?.orderId === orderIdRef.current) void syncMatching();
    };
    const handleCatalogEvent = () => {
      loadCatalogContextRef.current?.();
    };
    const resumeMatching = () => {
      if (!orderIdRef.current) {
        loadCatalogContextRef.current?.();
        return;
      }
      if (!isCurrent(orderIdRef.current)) return;
      updateCountdown();
      socketService.connect();
      socketService.joinOrderRoom(orderIdRef.current);
      void syncMatching();
    };
    // Polling recovers missed socket events; the search itself runs on the server.
    const poll = setInterval(() => {
      if (AppState.currentState === 'active') void syncMatching();
    }, 5000);
    const appState = AppState.addEventListener('change', state => {
      // A suspended request may contain an old snapshot. Fetch a fresh one on
      // return instead of letting that request block lifecycle recovery.
      pendingSync = null;
      if (state === 'active') resumeMatching();
    });

    socketService.on('order:matched', handleOrderAccepted);
    socketService.on('order.accepted', handleOrderAccepted);
    socketService.on('order.timeout', handleOrderTimeout);
    socketService.on('order:no_worker_found', handleOrderTimeout);
    socketService.on('order:status_changed', handleStatus);
    socketService.on('connect', resumeMatching);
    socketService.on('catalog:updated', handleCatalogEvent);
    socketService.on('service.updated', handleCatalogEvent);
    socketService.on('category.updated', handleCatalogEvent);

    return () => {
      disposed = true;
      syncMatchingRef.current = null;
      appState.remove();
      clearInterval(poll);
      socketService.off('order:matched', handleOrderAccepted);
      socketService.off('order.accepted', handleOrderAccepted);
      socketService.off('order.timeout', handleOrderTimeout);
      socketService.off('order:no_worker_found', handleOrderTimeout);
      socketService.off('order:status_changed', handleStatus);
      socketService.off('connect', resumeMatching);
      socketService.off('catalog:updated', handleCatalogEvent);
      socketService.off('service.updated', handleCatalogEvent);
      socketService.off('category.updated', handleCatalogEvent);
      clearInterval(countdownRef.current);
    };
  }, []);

  // ─── Photo Picker ──────────────────────────────────────────────────
  const pickPhoto = useCallback(async () => {
    console.log('🚀 [BookingService] Mở camera/album chọn ảnh sự cố...');
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        setErrorMessage('Cần quyền truy cập thư viện ảnh để tải ảnh sự cố!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: 5,
        quality: 0.7,
      });

      if (!result.canceled && result.assets) {
        const uris = result.assets.map((a) => a.uri);
        setEvidencePhotos((prev) => [...prev, ...uris].slice(0, 5));
        console.log('🚀 [BookingService] ✅ Đã chọn', uris.length, 'ảnh');
      }
    } catch (error) {
      console.error('🚀 [BookingService] ❌ Lỗi chọn ảnh:', error);
      setErrorMessage('Không thể mở thư viện ảnh. Vui lòng thử lại!');
    }
  }, []);

  const takePhoto = useCallback(async () => {
    console.log('🚀 [BookingService] Mở camera chụp ảnh sự cố...');
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        setErrorMessage('Cần quyền truy cập camera để chụp ảnh sự cố!');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.7,
        allowsEditing: false,
      });

      if (!result.canceled && result.assets?.[0]) {
        setEvidencePhotos((prev) => [...prev, result.assets[0].uri].slice(0, 5));
        console.log('🚀 [BookingService] ✅ Đã chụp 1 ảnh');
      }
    } catch (error) {
      console.error('🚀 [BookingService] ❌ Lỗi chụp ảnh:', error);
      setErrorMessage('Không thể mở camera. Vui lòng thử lại!');
    }
  }, []);

  const removePhoto = useCallback((index) => {
    setEvidencePhotos((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // ─── Submit order ──────────────────────────────────────────────────
  const submitOrder = useCallback(async (options = {}) => {
    if (submitLock.current) return null;
    submitLock.current = true;
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      if (!selectedService?.id) throw new Error('Vui lòng chọn dịch vụ hợp lệ');
      let bookingLat = options.lat ?? lat;
      let bookingLng = options.lng ?? lng;
      if (!validBookingCoordinates(bookingLat, bookingLng)) {
        const position = await getBookingLocation();
        bookingLat = position.lat;
        bookingLng = position.lng;
        setLat(bookingLat);
        setLng(bookingLng);
      }
      const requestedSchedule = options.scheduleType ?? scheduleType;
      const payload = {
        serviceId: selectedService.id,
        targetId: selectedService.targetId || targetId,
        categoryId: selectedService.categoryId,
        imageUrl: options.imageUrl,
        aiConfidence: options.aiConfidence,
        aiSuggestedCategoryId: options.aiSuggestedCategoryId,
        lat: bookingLat,
        lng: bookingLng,
        addressText: options.addressText ?? address,
        note: options.note ?? (note || `Yêu cầu dịch vụ: ${selectedService.name}`),
        evidencePhotos,
        scheduleType: requestedSchedule,
        scheduledAt: requestedSchedule === 'SCHEDULED' ? (options.scheduledAt ?? scheduledDate.toISOString()) : null,
        urgency,
        proposedPrice: parseFloat(proposedPrice) || 0,
        voucherCode: voucherCode.trim(),
      };

      console.log('🚀 [BookingService] Gửi yêu cầu đặt thợ:', payload);
      const result = await bookingService.createBooking(payload);

      const newOrderId = result.orderId;
      orderIdRef.current = newOrderId;
      setOrderId(newOrderId);
      matchingStatusRef.current = 'SEARCHING';
      setMatchingStatus('SEARCHING');
      deadlineRef.current = Date.parse(result.matchingExpiresAt || payload.scheduledAt || '') ||
        (Date.parse(result.createdAt || '') || Date.now()) + MATCHING_TIMEOUT_SECONDS * 1000;
      setRemainingSeconds(Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)));

      // Only redraw the wall-clock countdown. Do not depend on JS running in background.
      clearInterval(countdownRef.current);
      let requestedExpirySnapshot = false;
      countdownRef.current = setInterval(() => {
        if (matchingStatusRef.current !== 'SEARCHING') return;
        const seconds = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
        setRemainingSeconds(seconds);
        if (seconds === 0 && !requestedExpirySnapshot && AppState.currentState === 'active') {
          requestedExpirySnapshot = true;
          void syncMatchingRef.current?.();
        }
      }, 1000);

      // Join socket room for this order
      console.log('📡 [SocketService] Joining order room:', newOrderId);
      socketService.joinOrderRoom(newOrderId);
      // Covers a worker accepting before this device joined the order room.
      void syncMatchingRef.current?.();
      return result;
    } catch (err) {
      console.error('🚀 [BookingService] ❌ Lỗi tạo đơn:', err);
      setErrorMessage(err.message || 'Không thể tạo đơn hàng. Vui lòng thử lại!');
      return null;
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  }, [
    selectedService, lat, lng, address, note, evidencePhotos,
    scheduleType, scheduledDate, urgency, proposedPrice, voucherCode, getBookingLocation,
  ]);

  // ─── Cancel matching ──────────────────────────────────────────────
  const cancelMatching = useCallback(async () => {
    console.log('🚀 [BookingService] Hủy tìm thợ cho đơn:', orderId);
    clearInterval(countdownRef.current);
    matchingStatusRef.current = 'CANCELLED';
    orderIdRef.current = null;
    deadlineRef.current = null;
    setMatchingStatus('CANCELLED');

    if (orderId) {
      try {
        await bookingService.cancelBooking(orderId);
        socketService.leaveOrderRoom(orderId);
      } catch (error) {
        console.error('🚀 [BookingService] ❌ Lỗi hủy đơn:', error);
      }
    }

    // Reset after short delay
    setTimeout(() => {
      setMatchingStatus('IDLE');
      orderIdRef.current = null;
      setOrderId(null);
      setRemainingSeconds(MATCHING_TIMEOUT_SECONDS);
      setAssignedWorker(null);
    }, 300);
  }, [orderId]);

  // ─── Reset all ─────────────────────────────────────────────────────
  const resetMatching = useCallback(() => {
    clearInterval(countdownRef.current);
    matchingStatusRef.current = 'IDLE';
    deadlineRef.current = null;
    setMatchingStatus('IDLE');
    orderIdRef.current = null;
    setOrderId(null);
    setRemainingSeconds(MATCHING_TIMEOUT_SECONDS);
    setAssignedWorker(null);
  }, []);

  return {
    // Services
    services,
    selectedService,
    setSelectedService,
    // Form
    address, setAddress,
    lat, lng,
    note, setNote,
    evidencePhotos,
    scheduleType, setScheduleType,
    scheduledDate, setScheduledDate,
    urgency, setUrgency,
    proposedPrice, setProposedPrice,
    voucherCode, setVoucherCode,
    showDatePicker, setShowDatePicker,
    // Photos
    pickPhoto,
    takePhoto,
    removePhoto,
    // Matching
    matchingStatus,
    orderId,
    remainingSeconds,
    assignedWorker,
    // Actions
    isSubmitting,
    errorMessage,
    setErrorMessage,
    submitOrder,
    cancelMatching,
    resetMatching,
  };
}

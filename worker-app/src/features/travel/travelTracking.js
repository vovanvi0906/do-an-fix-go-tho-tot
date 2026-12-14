import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState, Platform } from "react-native";
import * as Location from "expo-location";
import { apiClient } from "../../services/api/apiClient";
import { tokenStorage } from "../../services/storage/tokenStorage";

export const TRAVEL_TASK = "fixgo-order-travel";
const KEY = "FIXGO_ORDER_TRAVEL";
let TaskManager;
try {
  TaskManager = require("expo-task-manager");
} catch {
  /* Native rebuild required for background service. */
}
let watcher,
  generation = 0,
  starting,
  sending = false,
  pendingPoint;
let state = {
  orderId: null,
  isTracking: false,
  currentLocation: null,
  error: "",
  background: false,
  lastSentAt: null,
};
const listeners = new Set();
const publish = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
};
export const getTravelState = () => state;
export const subscribeTravel = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const intent = async () => {
  try {
    return JSON.parse(await AsyncStorage.getItem(KEY));
  } catch {
    return null;
  }
};

export async function stopTravelTracking() {
  ++generation;
  watcher?.remove();
  watcher = null;
  pendingPoint = null;
  publish({ orderId: null, isTracking: false, background: false });
  await AsyncStorage.removeItem(KEY);
  try {
    if (
      TaskManager &&
      Platform.OS !== "web" &&
      (await Location.hasStartedLocationUpdatesAsync(TRAVEL_TASK))
    )
      await Location.stopLocationUpdatesAsync(TRAVEL_TASK);
  } catch {
    /* Removing the persisted session still prevents subsequent uploads. */
  }
}

async function sendPoint(session, location, version) {
  const coords = location?.coords;
  const capturedAt = Number(location?.timestamp);
  if (
    ![coords?.latitude, coords?.longitude, coords?.accuracy, capturedAt].every(
      Number.isFinite,
    ) ||
    coords.accuracy < 0 ||
    coords.accuracy > 100 ||
    capturedAt < Date.now() - 120000
  ) {
    if (version === generation)
      publish({
        error: "GPS chưa đủ chính xác. Hãy ra nơi thoáng và thử lại.",
      });
    return;
  }
  if (
    state.orderId === session.orderId &&
    state.currentLocation?.capturedAt >= capturedAt
  )
    return;
  const point = {
    lat: coords.latitude,
    lng: coords.longitude,
    accuracy: coords.accuracy,
    capturedAt,
  };
  if (version === generation)
    publish({ currentLocation: { ...coords, capturedAt }, error: "" });
  pendingPoint = { session, point, version };
  if (sending) return;
  sending = true;
  try {
    while (pendingPoint) {
      const next = pendingPoint;
      pendingPoint = null;
      const current = await intent();
      const user = await tokenStorage.getUser();
      if (current?.id !== next.session.id || user?.id !== next.session.userId)
        continue;
      try {
        const response = await apiClient.post(
          `/orders/${encodeURIComponent(next.session.orderId)}/travel/location`,
          next.point,
        );
        if (next.version === generation)
          publish({ lastSentAt: Date.now(), error: "" });
        const result = response?.data || response;
        if (result?.point && next.version === generation)
          publish({ lastSentAt: new Date(result.point.receivedAt).getTime() });
      } catch (error) {
        const code = error.status || error.response?.status;
        if ([401, 403, 404, 409].includes(code)) {
          if ((await intent())?.id === next.session.id)
            await stopTravelTracking();
        } else if (next.version === generation)
          publish({
            error:
              "Chưa gửi được GPS. Đang chờ kết nối; khách có thể thấy vị trí cũ.",
          });
      }
    }
  } finally {
    sending = false;
  }
}

export async function startTravelTracking(
  orderId,
  userId,
  requestPermission = false,
) {
  if (!orderId || !userId) return false;
  if (state.isTracking && state.orderId === orderId) return true;
  if (starting) {
    await starting;
    if (state.isTracking && state.orderId === orderId) return true;
  }
  const work = async () => {
    await stopTravelTracking();
    const version = generation;
    try {
      if (!(await Location.hasServicesEnabledAsync()))
        throw new Error("GPS đang tắt. Hãy bật vị trí trên điện thoại.");
      const permission = await (requestPermission
        ? Location.requestForegroundPermissionsAsync()
        : Location.getForegroundPermissionsAsync());
      if (version !== generation) return false;
      if (permission.status !== "granted")
        throw new Error("Cần quyền vị trí để chia sẻ hành trình tới khách.");
      const user = await tokenStorage.getUser();
      if (
        user?.id !== userId ||
        user?.role?.toUpperCase() !== "WORKER" ||
        version !== generation
      )
        return false;
      const session = { orderId, userId, id: `${Date.now()}-${Math.random()}` };
      await AsyncStorage.setItem(KEY, JSON.stringify(session));
      if (version !== generation) return false;
      publish({ orderId, error: "", currentLocation: null, lastSentAt: null });
      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 0,
        },
        (location) => {
          if (version === generation)
            void sendPoint(session, location, version);
        },
      );
      if (version !== generation) {
        sub.remove();
        return false;
      }
      watcher = sub;
      publish({ isTracking: true });
      void Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      })
        .then((location) => {
          if (version === generation)
            void sendPoint(session, location, version);
        })
        .catch(() => {
          if (version === generation)
            publish({ error: "Chưa lấy được GPS. Đang tiếp tục tìm vị trí…" });
        });
      if (
        Platform.OS !== "web" &&
        TaskManager &&
        (await TaskManager.isAvailableAsync())
      ) {
        const background = await Location.getBackgroundPermissionsAsync();
        if (background.status === "granted" && version === generation) {
          await Location.startLocationUpdatesAsync(TRAVEL_TASK, {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,
            distanceInterval: 0,
            pausesUpdatesAutomatically: false,
            showsBackgroundLocationIndicator: true,
            foregroundService: {
              notificationTitle: "FixGo · Đang đến khách",
              notificationBody:
                "Đang chia sẻ vị trí hành trình với khách của đơn này.",
              notificationColor: "#087F68",
              killServiceOnDestroy: false,
            },
          });
          if (version === generation) publish({ background: true });
          else if (await Location.hasStartedLocationUpdatesAsync(TRAVEL_TASK))
            await Location.stopLocationUpdatesAsync(TRAVEL_TASK);
        }
      }
      return true;
    } catch (error) {
      if (version === generation)
        publish({ error: error.message || "Không bật được GPS. Hãy thử lại." });
      return state.isTracking;
    }
  };
  starting = work();
  try {
    return await starting;
  } finally {
    starting = null;
  }
}

export async function enableTravelBackground() {
  if (
    Platform.OS === "web" ||
    !TaskManager ||
    !(await TaskManager.isAvailableAsync())
  )
    throw new Error("Cần bản app đã build để chia sẻ vị trí nền.");
  const result = await Location.requestBackgroundPermissionsAsync();
  if (result.status !== "granted")
    throw new Error(
      "Chọn “Luôn cho phép” trong cài đặt vị trí để tiếp tục chia sẻ khi mở bản đồ hoặc khóa màn hình.",
    );
  const current = await intent();
  if (current) {
    await stopTravelTracking();
    await startTravelTracking(current.orderId, current.userId, true);
  }
}

export async function handleTravelLocations({ data, error }) {
  if (error || !data?.locations?.length || AppState.currentState === "active")
    return;
  const current = await intent();
  if (current)
    await sendPoint(
      current,
      data.locations[data.locations.length - 1],
      generation,
    );
}
if (TaskManager && !TaskManager.isTaskDefined(TRAVEL_TASK))
  TaskManager.defineTask(TRAVEL_TASK, handleTravelLocations);

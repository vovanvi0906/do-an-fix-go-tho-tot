import { AppState } from "react-native";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { apiClient } from "../src/services/api/apiClient";
import {
  getTravelState,
  startTravelTracking,
  stopTravelTracking,
  handleTravelLocations,
} from "../src/features/travel/travelTracking";
import { tokenStorage } from "../src/services/storage/tokenStorage";
jest.mock("../src/services/api/apiClient", () => ({
  apiClient: { post: jest.fn() },
}));
jest.mock("../src/services/storage/tokenStorage", () => ({
  tokenStorage: { getUser: jest.fn() },
}));
jest.mock("expo-task-manager", () => ({
  isTaskDefined: () => false,
  defineTask: jest.fn(),
  isAvailableAsync: jest.fn(async () => false),
}));
jest.mock("expo-location", () => ({
  hasServicesEnabledAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  watchPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  hasStartedLocationUpdatesAsync: jest.fn(async () => false),
  getBackgroundPermissionsAsync: jest.fn(async () => ({status:"granted"})),
  startLocationUpdatesAsync: jest.fn(async () => {}),
  stopLocationUpdatesAsync: jest.fn(async () => {}),
  Accuracy: { High: 1 },
}));
const remove = jest.fn();
const gps = () => ({
  coords: { latitude: 10.8, longitude: 106.7, accuracy: 15 },
  timestamp: Date.now(),
});
const flush = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
beforeEach(async () => {
  await stopTravelTracking();
  jest.clearAllMocks();
  TaskManager.isAvailableAsync.mockResolvedValue(false);
  Location.hasStartedLocationUpdatesAsync.mockResolvedValue(false);
  tokenStorage.getUser.mockResolvedValue({ id: "u", role: "WORKER" });
  Location.hasServicesEnabledAsync.mockResolvedValue(true);
  Location.getForegroundPermissionsAsync.mockResolvedValue({
    status: "granted",
  });
  Location.requestForegroundPermissionsAsync.mockResolvedValue({
    status: "granted",
  });
  Location.watchPositionAsync.mockResolvedValue({ remove });
  Location.getCurrentPositionAsync.mockResolvedValue(gps());
  apiClient.post.mockResolvedValue({ success: true, data: { accepted: true } });
});
afterEach(async () => {
  await stopTravelTracking();
});
it("reuses a single watcher on repeated start and sends timestamped GPS via HTTP", async () => {
  await Promise.all([
    startTravelTracking("o", "u"),
    startTravelTracking("o", "u"),
  ]);
  await flush();
  expect(Location.watchPositionAsync).toHaveBeenCalledTimes(1);
  expect(apiClient.post).toHaveBeenCalledWith(
    "/orders/o/travel/location",
    expect.objectContaining({
      lat: 10.8,
      lng: 106.7,
      accuracy: 15,
      capturedAt: expect.any(Number),
    }),
  );
  expect(getTravelState().isTracking).toBe(true);
  await stopTravelTracking();
  expect(remove).toHaveBeenCalledTimes(1);
});
it("surfaces denied permission and disabled GPS without requesting during automatic restore", async () => {
  Location.getForegroundPermissionsAsync.mockResolvedValue({
    status: "denied",
  });
  expect(await startTravelTracking("o", "u")).toBe(false);
  expect(getTravelState().error).toContain("quyền vị trí");
  expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  Location.hasServicesEnabledAsync.mockResolvedValue(false);
  expect(await startTravelTracking("o", "u", true)).toBe(false);
  expect(getTravelState().error).toContain("GPS đang tắt");
});
it("removes a late watcher resolved after stop rather than restarting collection", async () => {
  let finish;
  Location.watchPositionAsync.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const start = startTravelTracking("o", "u");
  for (let i = 0; i < 40 && !finish; i++) await Promise.resolve();
  expect(finish).toBeDefined();
  await stopTravelTracking();
  finish({ remove });
  await start;
  expect(remove).toHaveBeenCalledTimes(1);
  expect(getTravelState().isTracking).toBe(false);
});
it("rejects inaccurate GPS and stops tracking when the server closes the travel stage", async () => {
  await startTravelTracking("o", "u");
  await flush();
  apiClient.post.mockClear();
  const callback = Location.watchPositionAsync.mock.calls[0][1];
  callback({
    ...gps(),
    coords: { latitude: 10.8, longitude: 106.7, accuracy: 200 },
  });
  await flush();
  expect(apiClient.post).not.toHaveBeenCalled();
  apiClient.post.mockRejectedValueOnce({ status: 409 });
  callback({ ...gps(), timestamp: Date.now() + 100 });
  await flush();
  expect(getTravelState().isTracking).toBe(false);
});
it("headless callbacks cannot send the previous account location after logout", async () => {
  await startTravelTracking("o", "u");
  await flush();
  apiClient.post.mockClear();
  const original = AppState.currentState;
  AppState.currentState = "background";
  tokenStorage.getUser.mockResolvedValue({ id: "other", role: "WORKER" });
  try {
    await handleTravelLocations({ data: { locations: [gps()] } });
    expect(apiClient.post).not.toHaveBeenCalled();
  } finally {
    AppState.currentState = original;
  }
});

it("starts native background tracking and uploads from a headless callback for the same account", async () => {
  TaskManager.isAvailableAsync.mockResolvedValue(true);
  await startTravelTracking("o", "u"); await flush();
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledWith("fixgo-order-travel", expect.objectContaining({timeInterval:5000, foregroundService:expect.any(Object)}));
  expect(getTravelState().background).toBe(true);
  apiClient.post.mockClear();
  const original=AppState.currentState; AppState.currentState="background";
  try {
    await handleTravelLocations({data:{locations:[{...gps(),timestamp:Date.now()+200}]}});
    expect(apiClient.post).toHaveBeenCalledWith("/orders/o/travel/location",expect.objectContaining({capturedAt:expect.any(Number)}));
  } finally {AppState.currentState=original;}
  Location.hasStartedLocationUpdatesAsync.mockResolvedValue(true);
  await stopTravelTracking(); expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledWith("fixgo-order-travel");
});

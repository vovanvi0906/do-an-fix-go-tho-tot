import { AppState } from "react-native";
import { renderHook, act } from "@testing-library/react-native";
import { apiClient } from "../src/services/api/apiClient";
import { socketService } from "../src/services/socket/socketService";
import { useTravelSnapshot } from "../src/features/travel/useTravelSnapshot";
jest.mock("../src/services/api/apiClient", () => ({
  apiClient: { get: jest.fn() },
}));
jest.mock("../src/services/socket/socketService", () => ({
  socketService: { on: jest.fn(), off: jest.fn(), joinOrderRoom: jest.fn() },
}));
const point = (age = 0) => ({
  lat: 10.8,
  lng: 106.7,
  accuracy: 10,
  capturedAt: new Date(Date.now() - age).toISOString(),
});
beforeEach(() => {
  AppState.currentState = "active";
  jest.useFakeTimers();
  jest.clearAllMocks();
  apiClient.get.mockResolvedValue({
    success: true,
    data: { orderId: "o", latest: point(), history: [point()] },
  });
});
afterEach(() => jest.useRealTimers());
it("ignores older and foreign socket points and marks old GPS without fabricating ETA", async () => {
  const hook = renderHook(() => useTravelSnapshot("o", true));
  await act(async () => {});
  const onPoint = socketService.on.mock.calls.find(
    ([name]) => name === "worker:location_update",
  )[1];
  const original = hook.result.current.latest;
  act(() => onPoint({ ...point(10000), orderId: "o" }));
  expect(hook.result.current.latest).toEqual(original);
  act(() => onPoint({ ...point(-1000), orderId: "other" }));
  expect(hook.result.current.latest).toEqual(original);
  apiClient.get.mockRejectedValue(new Error("offline"));
  await act(async () => jest.advanceTimersByTime(65000));
  expect(hook.result.current.stale).toBe(true);
  expect(hook.result.current.offline).toBe(true);
  expect(hook.result.current.latest).toEqual(original);
});
it("clears the old order and cancels its request on scope changes", async () => {
  let finish;
  apiClient.get.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const hook = renderHook(({ id }) => useTravelSnapshot(id, true), {
    initialProps: { id: "o" },
  });
  const signal = apiClient.get.mock.calls[0][1].signal;
  hook.rerender({ id: "other" });
  await act(async () =>
    finish({ data: { orderId: "o", latest: point(), history: [] } }),
  );
  expect(signal.aborted).toBe(true);
  expect(hook.result.current.latest).toBeNull();
});

import { renderHook, act } from "@testing-library/react-native";
import { useWorkerRoute } from "../src/features/orders/hooks/useWorkerRoute";
import { routingService } from "../src/services/api/routingService";
import { distanceToRoute } from "../src/features/orders/hooks/travelGeometry";
jest.mock("../src/services/api/routingService", () => ({
  routingService: { getRoute: jest.fn() },
  isValidCoordinate: (p) =>
    !!p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude),
  supportsTravelMode: (mode) => mode !== "MOTORCYCLE",
}));
const origin = { latitude: 10.8, longitude: 106.7 },
  dest = { latitude: 10.81, longitude: 106.71 };
const result = {
  coordinates: [
    [10.8, 106.7],
    [10.81, 106.71],
  ],
  formattedEta: "5 phút",
};
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  routingService.getRoute.mockResolvedValue(result);
});
afterEach(() => jest.useRealTimers());
it("does not pretend a car route supports motorcycles without a provider", async () => {
  const hook = renderHook(() =>
    useWorkerRoute(origin, dest, true, "o", "MOTORCYCLE"),
  );
  await act(async () => {});
  expect(routingService.getRoute).not.toHaveBeenCalled();
  expect(hook.result.current.supported).toBe(false);
});
it("limits stationary refreshes and recalculates after deviation", async () => {
  const hook = renderHook(
    ({ point }) => useWorkerRoute(point, dest, true, "o", "CAR", Date.now()),
    { initialProps: { point: origin } },
  );
  await act(async () => {});
  expect(routingService.getRoute).toHaveBeenCalledTimes(1);
  await act(async () => jest.advanceTimersByTime(60000));
  expect(routingService.getRoute).toHaveBeenCalledTimes(1);
  hook.rerender({ point: { latitude: 10.805, longitude: 106.72 } });
  await act(async () => jest.advanceTimersByTime(10000));
  expect(routingService.getRoute).toHaveBeenCalledTimes(2);
  expect(
    distanceToRoute(
      { latitude: 10.805, longitude: 106.72 },
      result.coordinates,
    ),
  ).toBeGreaterThan(60);
});
it("retries a failed route and aborts the old scope on unmount", async () => {
  routingService.getRoute.mockResolvedValueOnce(null);
  const hook = renderHook(() => useWorkerRoute(origin, dest, true, "o", "CAR"));
  await act(async () => {});
  await act(async () => jest.advanceTimersByTime(10000));
  expect(routingService.getRoute).toHaveBeenCalledTimes(2);
  const signal = routingService.getRoute.mock.calls[1][2];
  hook.unmount();
  expect(signal.aborted).toBe(true);
});

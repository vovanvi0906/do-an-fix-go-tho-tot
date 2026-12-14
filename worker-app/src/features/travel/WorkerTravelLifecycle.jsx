import { useEffect } from "react";
import { AppState } from "react-native";
import { orderService } from "../../services/api/orderService";
import { socketService } from "../../services/socket/socketService";
import {
  getTravelState,
  startTravelTracking,
  stopTravelTracking,
} from "./travelTracking";

export function WorkerTravelLifecycle({ userId }) {
  useEffect(() => {
    let alive = true,
      request = 0;
    const restore = async () => {
      if (AppState.currentState !== "active") return;
      const version = ++request;
      try {
        const order = await orderService.getCurrentWorkerOrder();
        if (!alive || version !== request) return;
        if (["WORKER_EN_ROUTE", "WORKER_ARRIVING"].includes(order?.status))
          await startTravelTracking(order.id, userId);
        else if (getTravelState().orderId) await stopTravelTracking();
      } catch {
        /* A network failure must not stop an active trip. */
      }
    };
    void restore();
    const timer = setInterval(restore, 30000);
    const app = AppState.addEventListener("change", (value) => {
      if (value === "active") void restore();
    });
    socketService.on("connect", restore);
    socketService.on("order:status_changed", restore);
    return () => {
      alive = false;
      ++request;
      clearInterval(timer);
      app.remove();
      socketService.off("connect", restore);
      socketService.off("order:status_changed", restore);
      void stopTravelTracking();
    };
  }, [userId]);
  return null;
}

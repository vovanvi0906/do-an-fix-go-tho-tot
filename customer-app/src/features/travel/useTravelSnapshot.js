import { useState, useEffect } from "react";
import { AppState } from "react-native";
import { apiClient } from "../../services/api/apiClient";
import { socketService } from "../../services/socket/socketService";

export function useTravelSnapshot(orderId, enabled) {
  const [snapshot, setSnapshot] = useState(null),
    [offline, setOffline] = useState(false),
    [now, setNow] = useState(Date.now());
  useEffect(() => {
    setSnapshot(null);
    setOffline(false);
    if (!enabled || !orderId) return;
    let alive = true,
      controller,
      fetching = false;
    const update = async () => {
      if (fetching || AppState.currentState !== "active") return;
      fetching = true;
      controller = new AbortController();
      try {
        const response = await apiClient.get(
          `/orders/${encodeURIComponent(orderId)}/travel`,
          { signal: controller.signal },
        );
        const data = response?.data || response;
        if (alive && data.orderId === orderId) {
          setSnapshot((previous) => {
            if (
              previous?.latest &&
              data.latest &&
              new Date(previous.latest.capturedAt) >
                new Date(data.latest.capturedAt)
            )
              return previous;
            return data;
          });
          setOffline(false);
        }
      } catch (error) {
        if (alive) {
          if ([401, 403, 404].includes(error.status || error.response?.status))
            setSnapshot(null);
          setOffline(true);
        }
      } finally {
        fetching = false;
      }
    };
    const onPoint = (event) => {
      if (
        event?.orderId !== orderId ||
        !event.capturedAt ||
        !Number.isFinite(event.lat) ||
        !Number.isFinite(event.lng) ||
        Math.abs(event.lat) > 90 ||
        Math.abs(event.lng) > 180 ||
        !Number.isFinite(new Date(event.capturedAt).getTime())
      )
        return;
      setSnapshot((previous) => {
        if (
          previous?.latest &&
          new Date(previous.latest.capturedAt) >= new Date(event.capturedAt)
        )
          return previous;
        const point = { ...event, receivedAt: event.timestamp };
        return {
          ...previous,
          orderId,
          latest: point,
          history: [...(previous?.history || []), point].slice(-1000),
        };
      });
      setOffline(false);
    };
    void update();
    socketService.on("worker:location_update", onPoint);
    socketService.on("connect", update);
    const clock = setInterval(() => setNow(Date.now()), 5000),
      poll = setInterval(update, 15000);
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") void update();
    });
    return () => {
      alive = false;
      controller?.abort();
      clearInterval(clock);
      clearInterval(poll);
      app.remove();
      socketService.off("worker:location_update", onPoint);
      socketService.off("connect", update);
    };
  }, [orderId, enabled]);
  const latest =
    enabled && snapshot?.orderId === orderId ? snapshot.latest : null;
  const age = latest
    ? Math.max(0, now - new Date(latest.capturedAt).getTime())
    : Infinity;
  return {
    latest,
    history:
      enabled && snapshot?.orderId === orderId ? snapshot.history || [] : [],
    offline,
    stale: !Number.isFinite(age) || age > 60000,
  };
}

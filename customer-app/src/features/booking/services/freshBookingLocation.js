import * as Location from 'expo-location';

export const BOOKING_FIX_TIMEOUT_MS = 20000;
const cancelled = () =>
  Object.assign(new Error('Đã hủy lấy vị trí.'), { code: 'LOCATION_CANCELLED' });

// A small accuracy radius is insufficient: Android may return an old GPS fix.
export function isFreshBookingFix(position, startedAt, now = Date.now()) {
  const coords = position?.coords;
  return (
    Number.isFinite(position?.timestamp) &&
    position.timestamp >= startedAt - 2000 &&
    position.timestamp <= now + 5000 &&
    Number.isFinite(coords?.latitude) &&
    Math.abs(coords.latitude) <= 90 &&
    Number.isFinite(coords?.longitude) &&
    Math.abs(coords.longitude) <= 180 &&
    Number.isFinite(coords?.accuracy) &&
    coords.accuracy >= 0
  );
}

export function freshBookingLocation(signal) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    let done = false,
      subscription,
      best,
      failures = 0;
    const cleanup = () => {
      clearTimeout(timer);
      subscription?.remove();
      signal?.removeEventListener('abort', abort);
    };
    const finish = (position, error) => {
      if (done) return;
      done = true;
      cleanup();
      if (error) reject(error);
      else resolve(position);
    };
    const abort = () => finish(null, cancelled());
    const unavailable = () =>
      new Error(
        'Chưa lấy được vị trí mới đủ tin cậy. Hãy ra nơi thoáng và thử lại, hoặc chọn ghim thủ công.',
      );
    const accept = (position) => {
      if (done || !isFreshBookingFix(position, startedAt)) return;
      if (
        !best ||
        position.coords.accuracy < best.coords.accuracy ||
        (position.coords.accuracy === best.coords.accuracy && position.timestamp > best.timestamp)
      )
        best = position;
      if (position.coords.accuracy <= 25) finish(position);
    };
    const failed = () => {
      if (++failures >= (Location.watchPositionAsync ? 2 : 1) && !best) finish(null, unavailable());
    };
    const timer = setTimeout(
      () => (best ? finish(best) : finish(null, unavailable())),
      BOOKING_FIX_TIMEOUT_MS,
    );
    if (signal?.aborted) {
      abort();
      return;
    }
    signal?.addEventListener('abort', abort);
    const options = {
      accuracy: Location.Accuracy.Highest ?? Location.Accuracy.High,
      mayShowUserSettingsDialog: true,
    };
    if (Location.watchPositionAsync) {
      Promise.resolve()
        .then(() =>
          Location.watchPositionAsync(
            { ...options, timeInterval: 1000, distanceInterval: 0 },
            accept,
            failed,
          ),
        )
        .then((value) => {
          if (done) value?.remove();
          else subscription = value;
        })
        .catch(failed);
    }
    Promise.resolve()
      .then(() => Location.getCurrentPositionAsync(options))
      .then(accept)
      .catch(failed);
  });
}

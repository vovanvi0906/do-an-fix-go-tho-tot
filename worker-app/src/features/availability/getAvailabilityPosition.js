import * as Location from 'expo-location';

const POSITION_TIMEOUT_MS = 30000;
const CACHE_TIMEOUT_MS = 1000;

export async function getAvailabilityPosition() {
  let timer;
  let cacheTimer;
  let expired = false;
  try {
    return await Promise.race([
      (async () => {
        if (!await Location.hasServicesEnabledAsync()) {
          throw new Error('Dịch vụ vị trí đang tắt. Hãy bật Vị trí trên điện thoại để nhận đơn.');
        }
        if (expired) return;
        // Cache lookup is optional: an error or a stalled lookup must not
        // prevent requesting a fresh fix. Retain the existing freshness limits.
        const recent = await Promise.race([
          Location.getLastKnownPositionAsync({
            maxAge: 60000,
            requiredAccuracy: 200,
          }).catch(() => null),
          new Promise(resolve => {
            cacheTimer = setTimeout(() => resolve(null), CACHE_TIMEOUT_MS);
          }),
        ]);
        clearTimeout(cacheTimer);
        if (expired) return;
        return recent || await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      })(),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          expired = true;
          reject(new Error('Chưa lấy được tọa độ sau 30 giây. Hãy thử ở nơi thoáng hơn rồi bật nhận đơn lại.'));
        }, POSITION_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    clearTimeout(cacheTimer);
  }
}

import * as Location from 'expo-location';

export async function getAvailabilityPosition() {
  let timer;
  try {
    return await Promise.race([
      (async () => {
        const recent = await Location.getLastKnownPositionAsync({
          maxAge: 60000,
          requiredAccuracy: 200,
        });
        return recent || await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      })(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Chưa lấy được vị trí. Kiểm tra GPS rồi thử bật nhận đơn lại.')), 10000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

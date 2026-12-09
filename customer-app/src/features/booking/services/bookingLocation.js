import * as Location from 'expo-location';

export function validBookingCoordinates(lat, lng) {
  return Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180;
}

export async function resolveBookingLocation() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new Error('Vui lòng cho phép truy cập vị trí hoặc chọn vị trí trên bản đồ');
  }
  let timer;
  try {
    const position = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Chưa lấy được vị trí. Vui lòng kiểm tra GPS hoặc chọn vị trí trên bản đồ.')), 15000);
      }),
    ]);
    const { latitude: lat, longitude: lng } = position.coords;
    if (!validBookingCoordinates(lat, lng)) throw new Error('Vị trí chưa hợp lệ. Vui lòng chọn vị trí trên bản đồ.');
    return { lat, lng };
  } finally {
    clearTimeout(timer);
  }
}

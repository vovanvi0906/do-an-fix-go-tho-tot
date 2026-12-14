import { useRef, type MutableRefObject } from 'react';

import { AppAlert as Alert } from '../../../components/feedback/appAlert';
import * as ImagePicker from 'expo-image-picker';

export function useScanImagePicker(onSelected: (uri: string) => void, generation: MutableRefObject<number>) {
  const picking = useRef(false);
  const pick = async (camera: boolean) => {
    if (picking.current) return;
    picking.current = true;
    const version = ++generation.current;
    try {
      const permission = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (version !== generation.current) return;
      if (permission.status !== 'granted') {
        Alert.alert('Cần quyền truy cập ảnh', camera ? 'Cho phép máy ảnh hoặc chọn ảnh từ thư viện.' : 'Cho phép thư viện hoặc chụp ảnh bằng máy ảnh.');
        return;
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85 };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (version === generation.current && !result.canceled && result.assets?.[0]?.uri) onSelected(result.assets[0].uri);
    } catch {
      if (version === generation.current) Alert.alert('Chưa mở được ảnh', 'Vui lòng thử máy ảnh hoặc thư viện ảnh.');
    } finally { picking.current = false; }
  };
  return { handleLaunchCamera: () => pick(true), handleLaunchLibrary: () => pick(false) };
}

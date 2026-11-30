import { useCallback, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { SUPPORT_LIMITS as L } from '../constants/statuses';

const EXT_MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const mimeOf = (asset) =>
  asset.mimeType || EXT_MIME[String(asset.fileName || asset.uri).split('.').pop()?.toLowerCase()] || null;

async function sizeOf(asset) {
  if (asset.fileSize) return asset.fileSize;
  try { return (await FileSystem.getInfoAsync(asset.uri, { size: true })).size || 0; } catch { return 0; }
}

// Client-side pre-checks for UX only; the backend re-validates bytes, type and size.
export function useAttachmentPicker() {
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const accept = useCallback(async (assets) => {
    const next = [];
    for (const asset of assets) {
      const mimeType = mimeOf(asset);
      const fileSize = await sizeOf(asset);
      if (!L.attachmentTypes.includes(mimeType)) { setError('Chỉ chấp nhận ảnh JPG, PNG hoặc WebP.'); continue; }
      if (fileSize > L.attachmentBytes) { setError('Mỗi ảnh phải nhỏ hơn 5MB.'); continue; }
      next.push({ uri: asset.uri, mimeType, fileSize, fileName: asset.fileName || null });
    }
    setFiles((current) => {
      const merged = [...current, ...next];
      if (merged.length > L.attachmentMax) setError(`Tối đa ${L.attachmentMax} ảnh đính kèm.`);
      return merged.slice(0, L.attachmentMax);
    });
  }, []);
  const pick = useCallback(async (source) => {
    setError('');
    const room = L.attachmentMax - files.length;
    if (room <= 0) return setError(`Tối đa ${L.attachmentMax} ảnh đính kèm.`);
    const permission = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return setError('Ứng dụng chưa được cấp quyền truy cập ảnh/camera.');
    const options = { mediaTypes: ['images'], quality: 0.7, exif: false, base64: false };
    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: room > 1, selectionLimit: room });
    if (!result.canceled) await accept(result.assets || []);
  }, [files.length, accept]);
  const remove = useCallback((uri) => { setError(''); setFiles((l) => l.filter((f) => f.uri !== uri)); }, []);
  const reset = useCallback(() => { setFiles([]); setError(''); }, []);
  return { files, error, pick, remove, reset };
}

import { apiClient } from './apiClient';
import type { AiDiagnosisResponse, FocusBox } from './ai.types';

export type * from './ai.types';

async function buildDiagnosisForm(
  imageUri: string,
  description: string,
  answers: Record<string, string | string[]>,
  focusBox?: FocusBox | null,
) {
  const form = new FormData();
  if (focusBox) form.append('focusBox', JSON.stringify(focusBox));
  if (imageUri.startsWith('blob:')) {
    const blob = await (await fetch(imageUri)).blob();
    form.append('image', blob, 'incident.jpg');
  } else {
    const candidate = imageUri.split(/[?#]/)[0].split('/').pop() || '';
    const name = /\.(jpe?g|png|webp)$/i.test(candidate) ? candidate : 'incident.jpg';
    const ext = name.split('.').pop()?.toLowerCase();
    form.append('image', { uri: imageUri, name, type: ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg' } as any);
  }
  form.append('description', description);
  form.append('answers', JSON.stringify(answers));
  return form;
}

export async function diagnoseIssueImage(
  imageUri: string,
  description = '',
  answers: Record<string, string | string[]> = {},
  focusBox?: FocusBox | null,
): Promise<AiDiagnosisResponse> {
  if (typeof imageUri !== 'string' || !/^(https?:\/\/[^\s]+|file:\/\/[^\s]+|content:\/\/[^\s]+|blob:[^\s]+)$/.test(imageUri)) {
    throw Object.assign(new Error('Ảnh không hợp lệ. Vui lòng chọn hoặc chụp lại ảnh.'), { code: 'IMAGE_URI_INVALID' });
  }
  let response: any;
  const isLocal = /^(file:|content:|ph:|blob:)/.test(imageUri);
  if (isLocal) {
    const upload = async () => apiClient.post('/orders/diagnose-upload', await buildDiagnosisForm(imageUri, description, answers, focusBox), {
      headers: { 'Content-Type': 'multipart/form-data' }, timeout: 45000,
    });
    try {
      response = await upload();
    } catch (err: any) {
      if (err?.code === 'ERR_NETWORK') response = await upload();
      else throw err;
    }
  } else {
    response = await apiClient.post('/orders/diagnose', { imageUrl: imageUri, description, answers }, { timeout: 30000 });
  }
  if (!response || !['suggested', 'needs_more_info', 'manual_selection', 'unavailable'].includes(response.status)) {
    throw new Error('Kết quả chẩn đoán chưa hợp lệ. Vui lòng thử lại.');
  }
  return {
    ...response,
    categoryName: response.suggestedCategoryName ?? 'Chọn dịch vụ',
    notes: response.message ?? '',
    confidence: response.confidence ?? null,
    estimatedPrice: { min: response.estimatedPriceMin ?? 0, max: response.estimatedPriceMax ?? null },
    imageUrl: response.imageUrl ?? imageUri,
  };
}

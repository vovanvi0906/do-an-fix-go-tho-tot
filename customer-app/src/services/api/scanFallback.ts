import type { AiDiagnosisResponse } from './ai.types';
import { catalogService } from './catalogService';

export async function createScanFallback(uri: string, error: { code?: string }): Promise<AiDiagnosisResponse> {
  const [categories, targets] = await Promise.allSettled([
    catalogService.getCategories(), catalogService.getTargets(),
  ]);
  const timeout = ['ECONNABORTED', 'ETIMEDOUT'].includes(error?.code || '');
  return {
    requestId: '', status: 'unavailable', source: 'unavailable', recognitionStatus: 'MODEL_UNAVAILABLE',
    imageUrl: uri, suggestedCategoryId: null, categoryName: 'Chọn đối tượng thủ công',
    suggestedTargetId: null, suggestedServiceId: null, suggestedServiceName: null,
    confidence: null, detectedLabels: [], targetCandidates: [], aiTargetOptions: [],
    requiresConfirmation: true, requiresManualSelection: true,
    notes: timeout ? 'Phân tích mất quá nhiều thời gian. Bạn có thể thử lại hoặc chọn đối tượng thủ công.'
      : 'Chưa kết nối được máy chủ. Thử lại hoặc chọn đối tượng thủ công khi danh mục tải được.',
    reasonCodes: [timeout ? 'SCAN_TIMEOUT' : 'SCAN_UNAVAILABLE'],
    availableCategories: categories.status === 'fulfilled' ? categories.value.filter(c => c.isActive !== false).map(c => ({ id: c.id, name: c.name })) : [],
    availableTargets: targets.status === 'fulfilled' && Array.isArray(targets.value) ? targets.value.filter(t => t.isActive !== false) : [],
    availableServices: [], estimatedPriceRange: null, estimatedPrice: { min: null, max: null },
  };
}

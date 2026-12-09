import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { validateDiagnosisInput } from './diagnosis-input-validator';
import { formatPriceRange } from './service-pricing';
import { detectorResult } from './detector-result';
import { recognitionFeedback } from './recognition-feedback';

/** Object recognition proposes identities; only the customer selects a service. */
export async function resolveDiagnosis(prisma, aiClient, input) {
  validateDiagnosisInput(input);
  const { imageUrl, description = '', answers = {} } = input;
  const categories = (await prisma.serviceCategory.findMany({ where: { isActive: true } })).filter(c => c.isActive !== false);
  const targets = (await prisma.serviceTarget.findMany({
    where: { isActive: true, categoryId: { in: categories.map(c => c.id) } },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  })).filter(t => t.isActive !== false && categories.some(c => c.id === t.categoryId));
  const result = {
    requestId: input.requestId || randomUUID(), status: 'manual_selection', recognitionStatus: 'UNKNOWN',
    source: 'manual', decisionSource: 'manual', modelVersion: 'fixgo-object-v1',
    modelInfo: { objectRecognition: 'CLIP ViT-B/32', categoryClassification: 'YOLOv8n-cls FixGo' },
    imageUrl, issueDescription: description, confidence: null, similarity: null,
    requiresConfirmation: true, requiresManualSelection: true, needsMoreInfo: true,
    suggestedCategoryId: null, suggestedCategoryName: null, suggestedTargetId: null, suggestedTargetName: null,
    suggestedServiceId: null, suggestedServiceName: null, category: null, target: null, service: null,
    detectedLabels: [], targetCandidates: [], aiTargetOptions: [], availableTargets: [],
    availableCategories: categories.map(c => ({ id:c.id, name:c.name, basePrice:Number(c.basePrice) })),
    availableServices: [], suggestedServices: [], services: [],
    estimatedPriceMin: null, estimatedPriceMax: null, estimatedPriceRange: null,
    message: 'Chọn hoặc xác nhận đối tượng để xem dịch vụ.',
  };
  const targetFor = id => typeof id === 'string' && id ? targets.find(t => t.id === id || t.slug === id) : null;
  const categoryFor = t => categories.find(c => c.id === t?.categoryId);
  let category = answers.categoryId ? categories.find(c => c.id === answers.categoryId) : null;
  if (answers.categoryId && !category) throw new BadRequestException('Danh mục không khả dụng');
  const target = answers.targetId ? targets.find(t => t.id === answers.targetId) : null;
  if (answers.targetId && !target) throw new BadRequestException('Đối tượng không khả dụng');
  if (target && category && target.categoryId !== category.id) throw new BadRequestException('TARGET_CATEGORY_MISMATCH');
  if (target) category = categoryFor(target);

  if (!answers.targetId && !answers.categoryId) {
    const ai = await aiClient.diagnoseIncident(imageUrl, '', result.requestId);
    result.recognitionStatus = ['RECOGNIZED','AMBIGUOUS','UNKNOWN','INVALID_IMAGE','MODEL_UNAVAILABLE'].includes(ai.recognitionStatus)
      ? ai.recognitionStatus : 'MODEL_UNAVAILABLE';
    if (ai.engine === 'model') {
      result.source = result.decisionSource = 'model';
      const detector = detectorResult(ai, targets, categories);
      if (detector) Object.assign(result, detector);
      const candidates = (Array.isArray(ai.targetCandidates) ? ai.targetCandidates : []).slice(0, 10);
      result.targetCandidates = detector ? detector.targetCandidates : candidates.flatMap(c => {
        const t = targetFor(c?.targetId), cat = categoryFor(t);
        if (!t || !cat || typeof c.similarity !== 'number' || !Number.isFinite(c.similarity) || c.similarity < .2 || c.similarity > 1) return [];
        return [{ targetId:t.id, targetName:t.name, targetCategory:cat.slug, categoryId:cat.id,
          categoryName:cat.name, similarity:c.similarity, rankingScore:c.rankingScore ?? c.similarity }];
      }).filter((c,i,all) => all.findIndex(v => v.targetId === c.targetId) === i);
      if (detector) result.recognitionStatus = detector.detections.length === 1 && detector.detections[0].targets.length === 1
        ? 'RECOGNIZED' : detector.detections.length ? 'AMBIGUOUS' : 'UNKNOWN';
      const suggested = result.recognitionStatus === 'RECOGNIZED'
        ? (detector ? detector.targetCandidates[0] : result.targetCandidates.find(c => c.targetId === targetFor(ai.suggestedTargetId)?.id)) : null;
      if (suggested) {
        category = categories.find(c => c.id === suggested.categoryId);
        result.suggestedTargetId = suggested.targetId; result.suggestedTargetName = suggested.targetName;
        result.similarity = suggested.similarity ?? null; result.detectedLabels = [suggested.targetName];
      } else if (result.targetCandidates.length) result.recognitionStatus = 'AMBIGUOUS';
      else result.recognitionStatus = 'UNKNOWN';
      result.aiTargetOptions = result.targetCandidates.filter((c,i,all) => all.findIndex(v => v.targetId === c.targetId) === i).map(c => ({ id:c.targetId, name:c.targetName, categoryId:c.categoryId }));
    } else {
      result.status = 'unavailable'; result.source = result.decisionSource = 'unavailable';
      result.message = result.recognitionStatus === 'INVALID_IMAGE' ? 'Ảnh chưa hợp lệ. Chụp rõ một đối tượng hoặc chọn thủ công.' : 'AI chưa sẵn sàng. Bạn có thể chọn đối tượng thủ công.';
      Object.assign(result, recognitionFeedback(ai));
    }
  }
  if (category) {
    result.category = { id:category.id, name:category.name, slug:category.slug };
    result.suggestedCategoryId=category.id; result.suggestedCategoryName=category.name;
    if (result.status !== 'unavailable') result.status='needs_more_info';
  }
  // Ambiguous recognition may span categories. Do not hide those candidates.
  const visibleTargets = answers.categoryId && !target ? targets.filter(t => t.categoryId === category.id) : targets;
  result.availableTargets=visibleTargets.map(t => ({ id:t.id,name:t.name,slug:t.slug,categoryId:t.categoryId }));
  if (!target) {
    if (answers.serviceId) throw new BadRequestException('Vui lòng xác nhận đối tượng trước khi chọn dịch vụ.');
    return result;
  }
  result.target={id:target.id,name:target.name,slug:target.slug,categoryId:target.categoryId};
  result.suggestedTargetId=target.id; result.suggestedTargetName=target.name;
  result.requiresConfirmation=false; result.recognitionStatus='RECOGNIZED';
  const services=await prisma.service.findMany({
    where:{ targetId:target.id,categoryId:category.id,isActive:true,category:{isActive:true},target:{isActive:true} },
    orderBy:[{name:'asc'},{id:'asc'}],
  });
  const items=services.filter(s => s.isActive !== false && s.targetId === target.id && s.categoryId === category.id).map(s => ({...s,basePrice:s.basePrice==null?null:Number(s.basePrice),maxPrice:s.maxPrice==null?null:Number(s.maxPrice)}));
  result.services=result.availableServices=result.suggestedServices=items;
  result.message=items.length ? 'Chọn dịch vụ hiện có cho đối tượng đã xác nhận.' : 'Đối tượng này chưa có dịch vụ đang hoạt động.';
  if (!answers.serviceId) return result;
  const service=items.find(s => s.id === answers.serviceId && s.targetId === target.id && s.categoryId === category.id);
  if (!service) throw new BadRequestException('Dịch vụ không khả dụng hoặc không thuộc đối tượng.');
  const price=formatPriceRange(service.basePrice,service.maxPrice,service.unit);
  return {...result,status:'suggested',source:'manual',decisionSource:'manual',needsMoreInfo:false,
    requiresManualSelection:false,service,suggestedServiceId:service.id,suggestedServiceName:service.name,
    estimatedPriceMin:price.min,estimatedPriceMax:price.max,estimatedPriceRange:price,
    message:'Dịch vụ bạn đã chọn. Giá lấy từ danh mục hiện tại.'};
}

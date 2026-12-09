# Service recommendation và ánh xạ

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Thuật toán — VERIFIED_CODE

1. Fetch service-targets từ backend,filter active target/category; fallback target_catalog.py khi không có data. Slug là key,UUID là targetId. prompts_for ưu tiên neutral DB prompt edit mới,curated override hoặc neutral/static fallback; lọc fault words. English identity prompts bridge với Vietnamese display names; không LLM translation hay object-alias table.
2. CLIP normalized image vector,normalized prompt vectors averaged per target rồi normalize. Global cosine không category hard gate;negative prototype thắng→UNKNOWN;top<=3similarity>=.20;auto requires>=2comparisons and margin>=.01. Không probability calibration.
3. resolveDiagnosis lấy active category/targets; chỉ call AI nếu chưa manual category/target. targetFor nhận UUID/slug,revalidate DB;finite similarity[.2,1],dedup UUID. Không tin AI name/category làm authoritative.
4. Chưa answers.targetId thì chỉ candidates/manual picker. Sau explicit targetId validate target/category,query all services active,targetId+categoryId+active relations,order name/id. services/availableServices/suggestedServices cùng list; không symptom score/rank.
5. answers.serviceId phải thuộc list,else400. status suggested,source manual,price từ Decimal DB qua formatPriceRange;không AI-generated price/service.

Keywords/description/symptom/alias không rank services trong current resolver. Vector similarity chỉ object identity. Rule-based phần active relationship validation/ranking gates/manual flow. Unknown target/inactive service bị loại/400. Catalog fallback stale được backend revalidate;sync chưa durable multiworker retry. Multiple target candidates là alternative identities,không multiple instances. User focus crop/chụp lại để tách thiết bị. Low margin AMBIGUOUS;low cosine/negative UNKNOWN;model unavailable manual fallback.

## Object/defect/cause/service

Object identity=CLIP;visible defect detector=trial modules present but inactive;technical cause=không current model/rule;service=DB+user selection. Symptom schema/aliases tồn tại không chứng minh current scan khai thác. Mapping đầy đủ70UUID/slug/prompts tại object-model-mapping.json và05.


`server/src/modules/orders/diagnosis/diagnosis-resolver.js` (VERIFIED_CODE)

```javascript
import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { validateDiagnosisInput } from './diagnosis-input-validator';
import { formatPriceRange } from './service-pricing';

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
      const candidates = (Array.isArray(ai.targetCandidates) ? ai.targetCandidates : []).slice(0, 10);
      result.targetCandidates = candidates.flatMap(c => {
        const t = targetFor(c?.targetId), cat = categoryFor(t);
        if (!t || !cat || typeof c.similarity !== 'number' || !Number.isFinite(c.similarity) || c.similarity < .2 || c.similarity > 1) return [];
        return [{ targetId:t.id, targetName:t.name, targetCategory:cat.slug, categoryId:cat.id,
          categoryName:cat.name, similarity:c.similarity, rankingScore:c.rankingScore ?? c.similarity }];
      }).filter((c,i,all) => all.findIndex(v => v.targetId === c.targetId) === i);
      const suggested = result.recognitionStatus === 'RECOGNIZED'
        ? result.targetCandidates.find(c => c.targetId === targetFor(ai.suggestedTargetId)?.id) : null;
      if (suggested) {
        category = categories.find(c => c.id === suggested.categoryId);
        result.suggestedTargetId = suggested.targetId; result.suggestedTargetName = suggested.targetName;
        result.similarity = suggested.similarity; result.detectedLabels = [suggested.targetName];
      } else if (result.targetCandidates.length) result.recognitionStatus = 'AMBIGUOUS';
      else result.recognitionStatus = 'UNKNOWN';
      result.aiTargetOptions = result.targetCandidates.map(c => ({ id:c.targetId, name:c.targetName, categoryId:c.categoryId }));
    } else {
      result.status = 'unavailable'; result.source = result.decisionSource = 'unavailable';
      result.message = result.recognitionStatus === 'INVALID_IMAGE' ? 'Ảnh chưa hợp lệ. Chụp rõ một đối tượng hoặc chọn thủ công.' : 'AI chưa sẵn sàng. Bạn có thể chọn đối tượng thủ công.';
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

```

# API contracts

Khảo sát05/12/2026 Asia/Ho_Chi_Minh;working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source;VERIFIED_DATABASE=DB;VERIFIED_RUNTIME=thực thi;VERIFIED_EXTERNAL=nguồn ngoài;INFERRED=suy luận;PROPOSED=đề xuất;UNKNOWN=chưa xác định;NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## API contract — VERIFIED_CODE

Backend global prefix `/api` (server/src/main.js). @Public ở hai diagnosis routes override class guards; không giả định scan yêu cầu JWT. AI authenticated facade khác public Orders scan. Không gọi upload/analysis có thể ghi storage/order trong khảo sát. No dedicated customer scan history/AI feedback route found in active scan path; AIAnalysis model tồn tại nhưng resolveDiagnosis không ghi history. General feedback/order review khác AI recognition feedback.

| HTTP | Endpoint | Request | Response | Authentication | Controller | Service |
|---|---|---|---|---|---|---|
| POST | /api/orders/diagnose | JSON imageUrl,description?,answers?{categoryId,targetId,serviceId} | object response below | Public @Public | OrdersController.diagnose | OrdersService.diagnose→resolveDiagnosis |
| POST | /api/orders/diagnose-upload | multipart image,description,answers JSON,focusBox JSON | same + stored imageUrl | Public @Public | OrdersController.diagnoseUpload | DiagnosisUploadInterceptor→diagnose |
| GET | /api/service-categories | none | Category[] include active services | Public | ServicesController.getCategories | ServicesService |
| GET | /api/service-categories/tree | none | Category[]→targets[]→services[] active | Public | getCategoryTree | ServicesService |
| GET | /api/service-targets | categoryId? | Target[]+category+_count.services | Public | getTargets | ServicesService |
| GET | /api/services | categoryId?,targetId?,page?,limit?,search? | Service[] or{items,total,page,limit,hasMore} | Public | getServices | ServicesService |
| GET | /api/services/:id | id | Service+category+target or404 | Public | getServiceById | ServicesService |
| POST | /api/ai/analyze-incident | orderId?,imageUrl,description? | raw Python result | JWT | AiController.analyzeIncident | AiService→FastApiAiClient |
| POST | /api/ai/analyze-before-after | orderId?,beforeImageUrl,afterImageUrl | comparison result | JWT | AiController.analyzeBeforeAfter | AiService→FastApiAiClient |
| POST | /ai/v2/diagnose | file multipart or imageUrl JSON/Form,description? | DiagnosisV2Response | No auth guard | router.diagnose_v2 | recognize |
| POST | /ai/diagnose; /api/v1/ai/diagnose | legacy input | delegated DiagnosisV2Response | No auth guard | main.diagnose | diagnose_v2 |
| GET | /health; / | none | version,engine,models_loaded,weights_available | Public | main.health_check | app.state |
| GET | /ai/v2/catalog/status | none | source,version,updatedAt,targetCount,visualTargetCount | Public | router.catalog_status_endpoint | get_catalog_state |
| POST | /ai/v2/catalog/sync; /ai/sync-targets; /api/v1/ai/sync-targets | none | CatalogSyncResponse | Loopback client | sync_catalog_endpoint/main.sync_targets | reload_targets |
| POST | /ai/v2/internal/diagnose-debug | diagnose input + token header | {result,debug} | flag+dev/staging/test+token | diagnose_debug | diagnose_v2 |
| POST | /ai/compare-before-after; /api/v1/ai/analyze-before-after | JSON URLs or beforeFile/afterFile | CompareBeforeAfterResponse | No guard shown | main.compare_before_after | analyze_before_after_opencv |

## Backend actual response schema

resolveDiagnosis trả requestId,status(manual_selection|needs_more_info|suggested|unavailable),recognitionStatus(RECOGNIZED|AMBIGUOUS|UNKNOWN|INVALID_IMAGE|MODEL_UNAVAILABLE),source,decisionSource,modelVersion,modelInfo,imageUrl,issueDescription,confidence:null,similarity:number|null,requiresConfirmation,requiresManualSelection,needsMoreInfo,suggestedCategory/Target/ServiceId/Name,category,target,service,detectedLabels[],targetCandidates[],aiTargetOptions[],availableTargets[],availableCategories[],availableServices/suggestedServices/services[],optional message/estimatedPriceMin/Max/Range. Backend targetCandidate fields targetId,targetName,targetCategory,categoryId,categoryName,similarity,rankingScore. DTO below is not full input validation; validateDiagnosisInput also applies URL/answer constraints. Full executable response builder in06.


`server/src/modules/orders/dto/diagnose-order.dto.js` — VERIFIED_CODE

```javascript
import { IsNotEmpty, IsString, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DiagnoseOrderDto {
  @ApiProperty({
    type: String,
    description: 'URL HTTPS của ảnh đối tượng cần nhận diện',
    example: 'https://storage.fixgo.vn/issues/cb-chap-chay.jpg',
  })
  @IsString({ message: 'imageUrl phải là chuỗi ký tự hợp lệ' })
  @IsNotEmpty({ message: 'imageUrl không được để trống' })
  imageUrl;

  @ApiPropertyOptional({
    type: String,
    description: 'Ghi chú thủ công cho thợ; không dùng để chẩn đoán bằng AI',
    example: 'Aptomat tổng trong nhà bị nổ lép bép và bốc khói đen',
  })
  @IsOptional()
  @IsString({ message: 'description phải là chuỗi ký tự' })
  description;

  @ApiPropertyOptional({
    type: Object,
    description:
      'Xác nhận đối tượng/dịch vụ: categoryId, targetId, serviceId. Không nhận symptom/damage answers.',
  })
  @IsOptional()
  @IsObject()
  answers;
}

```

`ai-service/recommendation/schemas.py` — VERIFIED_CODE

```python
from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field

class CategoryCandidate(BaseModel):
    id: str
    slug: str
    name: str
    confidence: float
    provenance: str = 'category_support'

class TargetCandidate(BaseModel):
    targetId: str
    targetName: str
    targetCategory: str
    similarity: float
    rankingScore: float
    margin: Optional[float] = None
    comparisons: int = 0
    provenance: str = 'clip_global_cosine'

class DiagnosisV2Request(BaseModel):
    imageUrl: Optional[str] = None
    description: Optional[str] = ''

class DiagnosisV2Response(BaseModel):
    recognitionStatus: Literal['RECOGNIZED','AMBIGUOUS','UNKNOWN','INVALID_IMAGE','MODEL_UNAVAILABLE'] = 'MODEL_UNAVAILABLE'
    suggestedCategoryId: Optional[str] = None
    suggestedCategoryName: Optional[str] = None
    suggestedTargetId: Optional[str] = None
    suggestedTargetName: Optional[str] = None
    categoryCandidates: List[CategoryCandidate] = Field(default_factory=list)
    targetCandidates: List[TargetCandidate] = Field(default_factory=list)
    similarity: Optional[float] = None
    confidence: None = None  # No calibrated probability is available.
    detectedLabels: List[str] = Field(default_factory=list)
    requiresConfirmation: bool = True
    decision_source: str = 'unavailable'
    engine: str = 'unavailable'
    model_version: str = 'fixgo-object-v1'
    modelInfo: Dict[str, Any] = Field(default_factory=lambda: {'objectRecognition':'CLIP ViT-B/32', 'categoryClassification':'YOLOv8n-cls FixGo'})
    notes: str = ''

class CatalogSyncResponse(BaseModel):
    status: str
    version: str
    categoryCount: int
    targetCount: int

```
## Runtime GETs — VERIFIED_RUNTIME

Health200,categories200,targets200,catalogStatus200,Python openapi200. Full actual generated OpenAPI schemas and sanitized public responses stored runtime-evidence.json. source backend,targetCount70,visualTargetCount66. Other API rows VERIFIED_CODE/NOT RUN; authenticated order/storage mutations skipped.

## Error/timeout/limits — VERIFIED_CODE

10MiB image,one file,JPG/PNG/WebP MIME+magic. Python16Mpixels/min32side. focus crop child timeout5s,failure falls back original. Storage errors mapped400invalid/413size/502unavailable/504timeout. Python invalid image returns schema status INVALID_IMAGE (normally200),not necessarily HTTP400. Unknown/low-margin/model-down return candidate/manual states,confidence=null;multiple candidates are alternatives,not bbox objects.

Mobile upload45s;URL JSON30s;retry once only ERR_NETWORK local upload. Backend FastApiAiClient15s per route,v2 then legacy,aggregate can reach30s+overhead;mobile30s may expire first. Python remote fetch8s socket+bounded stream,up to4redirect attempts. App shared alert/manual fallback for network+timeout,not distinct timeout screen. No measured E2E latency guarantee.

## Supplementary route declarations (admin/upload/feedback)

Below is exhaustive decorator index for relevant controllers found, NOT RUN. Prefix/method/guards are actual source; administration dataset endpoints are separate from Customer inference. This index is evidence discovery, not permission to execute mutations.

### `server/src/modules/admin/admin-categories-v1.controller.js`

```text
39: @Controller('v1/admin/categories')
40: @UseGuards(JwtAuthGuard, RolesGuard)
41: @Roles('ADMIN')
53: @Get()
83: @Post()
94: @Put(':id')
106: @Patch(':id/toggle')
118: @Delete(':id')
```

### `server/src/modules/admin/admin-services-v1.controller.js`

```text
37: @Controller('v1/admin/services')
38: @UseGuards(JwtAuthGuard, RolesGuard)
39: @Roles('ADMIN')
50: @Get()
79: @Get('categories')
92: @Post()
103: @Put(':id')
115: @Patch(':id')
127: @Patch(':id/toggle')
141: @Delete(':id')
```

### `server/src/modules/admin/admin.controller.js`

```text
33: @Controller('admin')
34: @UseGuards(JwtAuthGuard, RolesGuard)
35: @Roles('ADMIN')
46: @Get('users')
65: @Get('users/:id')
73: @Post('users')
82: @Patch('users/:id')
90: @Delete('users/:id')
103: @Post('service-categories')
110: @Patch('service-categories/:id')
121: @Get('workers')
137: @Post('workers/:id/approve')
146: @Patch('workers/:id/approve')
155: @Post('workers/:id/reject')
164: @Patch('workers/:id/reject')
173: @Delete('workers/:id')
185: @Get('orders')
199: @Get('orders/:id')
208: @Patch('orders/:id/status')
221: @Patch('orders/:id/cancel')
229: @Delete('orders/:id')
240: @Get('service-categories')
246: @Get('services/targets')
254: @Post('services/targets/sync-ai')
260: @Post('services/targets')
267: @Patch('services/targets/:id')
274: @Patch('services/targets/:id/toggle')
281: @Delete('services/targets/:id')
288: @Get('services')
304: @Post('services')
311: @Patch('services/:id')
320: @Patch('services/:id/toggle')
329: @Delete('services/:id')
347: @Get('analytics/overview')
359: @Get('analytics/revenue')
373: @Get('analytics/services-distribution')
381: @Get('analytics/top-workers')
387: @Get('analytics/export')
403: @Get('settings')
411: @Patch('settings')
422: @Get('dashboard/overview')
436: @Get('stats')
```

### `server/src/modules/admin/dashboard-v1.controller.js`

```text
27: @Controller('v1/dashboard')
28: @UseGuards(JwtAuthGuard, RolesGuard)
29: @Roles('ADMIN')
41: @Get('overview')
63: @Get('activities')
81: @Get('service-distribution')
```

### `server/src/modules/ai/ai.controller.js`

```text
18: @UseGuards(JwtAuthGuard)
20: @Controller('ai')
27: @Post('verify-face')
38: @Post('analyze-before-after')
49: @Post('analyze-incident')
```

### `server/src/modules/ai01-review/ai01-permissions.controller.js`

```text
9: @ApiTags('admin-ai01-permissions') @ApiBearerAuth() @Controller('admin/ai01/permissions') @UseGuards(JwtAuthGuard,RolesGuard,Ai01AuthConfigurationGuard) @Roles('ADMIN') @Dependencies(Ai01PermissionsService)
12: @Get() @ApiOperation({summary:'Tài khoản Admin thật và vai trò AI; ADMIN active, không cần bootstrap'}) @Bind(Req(),Query())
14: @Post('grant') @ApiOperation({summary:'Cấp vai trò AI cho user khác, không tự cấp, không đổi DB'}) @ApiBody({type:GrantAi01PermissionDto}) @Bind(Req(),Body())
16: @Post('revoke') @ApiOperation({summary:'Thu hồi vai trò AI, giữ nguyên lịch sử'}) @ApiBody({type:RevokeAi01PermissionDto}) @Bind(Req(),Body())
```

### `server/src/modules/ai01-review/ai01-review.controller.js`

```text
16: @Controller('admin/ai01')
17: @UseGuards(JwtAuthGuard, Ai01AuthConfigurationGuard)
21: @Get('access') @ApiOperation({ summary: 'Vai trò AI của authenticated FixGo principal; không tự cấp quyền' })
23: @Get('data/:operation') @ApiOperation({ summary: 'Đọc dữ liệu AI-01 theo quyền; reviewer chỉ thấy bản của mình' })
25: @Post('actions/:operation') @ApiOperation({ summary: 'Quyết định của user FixGo; gọi approval gate TASK 03C' }) @ApiBody({ type: ReviewActionDto })
27: @Get('dataset/limits') @UseGuards(RolesGuard) @Roles('ADMIN')
30: @Post('dataset/preview') @UseGuards(RolesGuard) @Roles('ADMIN')
38: @Get('dataset/batches/:batchId') @UseGuards(RolesGuard) @Roles('ADMIN')
41: @Post('dataset/batches/:batchId/validate') @UseGuards(RolesGuard) @Roles('ADMIN')
44: @Post('dataset/batches/:batchId/items/:itemId') @UseGuards(RolesGuard) @Roles('ADMIN')
47: @Post('dataset/images')
48: @UseGuards(RolesGuard) @Roles('ADMIN')
58: @Get('images/:imageId') @ApiOperation({ summary: 'Ảnh pilot có JWT và quyền AI; không trả filesystem path' })
60: @Get('images/:imageId/related/:memberId') @ApiOperation({ summary: 'Ảnh family chỉ cho điều phối/phân xử' })
62: @Get('exports/:file') @ApiOperation({ summary: 'Tải approved artifact đã kiểm hash, chỉ Coordinator' })
64: @Get('solo/images/:imageId') @ApiOperation({ summary: 'Ảnh chế độ một người; chỉ Admin active' })
66: @Get('solo/images/:imageId/related/:memberId')
68: @Get('solo/exports/:file') @ApiOperation({ summary: 'Bản xuất solo-development; không phải GT độc lập' })
70: @Get('fast/images/:imageId') @ApiOperation({ summary: 'Ảnh gán nhãn nhanh phát triển; chỉ Admin active' })
72: @Get('fast/exports/:file') @ApiOperation({ summary: 'Tải solo-development đã kiểm hash và audit; chỉ Admin chủ bản xuất' })
74: @Get('fast/quality/images/:imageId') @ApiOperation({ summary: 'Ảnh bản sao quality cho Admin sửa bbox; không sửa raw' })
```

### `server/src/modules/feedback/admin-feedback.controller.js`

```text
12: @Controller('admin/feedback')
13: @UseGuards(JwtAuthGuard, RolesGuard)
14: @Roles('ADMIN')
21: @Get()
28: @Get(':id')
35: @Patch(':id/read')
42: @Post(':id/reply')
```

### `server/src/modules/feedback/feedback.controller.js`

```text
10: @Controller('feedback')
11: @UseGuards(JwtAuthGuard, RolesGuard)
12: @Roles('CUSTOMER', 'WORKER')
19: @Post()
26: @Get('my')
```

### `server/src/modules/services/services.controller.js`

```text
14: @Controller()
21: @Get('service-categories')
30: @Get('service-categories/tree')
39: @Get('service-targets')
50: @Get('services')
65: @Get('services/:id')
```



## Validation và AI01 dispatch contract bổ sung


`server/src/modules/orders/diagnosis/diagnosis-input-validator.js` — VERIFIED_CODE

```javascript
import { BadRequestException } from '@nestjs/common';
import { isIP } from 'node:net';

export function validateDiagnosisInput(input) {
  const {imageUrl,description='',answers={}}=input || {};
  if (typeof imageUrl!=='string' || imageUrl.length>4096 || typeof description!=='string' || description.length>5000 || !answers || typeof answers!=='object' || Array.isArray(answers))
    throw new BadRequestException('Dữ liệu nhận diện không hợp lệ');
  try {
    const url=new URL(imageUrl);
    const allowedHosts=(process.env.AI_IMAGE_ALLOWED_HOSTS || 'res.cloudinary.com').split(',').map(h=>h.trim().toLowerCase()).filter(Boolean);
    if(!allowedHosts.includes(url.hostname.toLowerCase()) || url.protocol!=='https:' || url.username || url.password || (url.port && url.port!=='443') || isIP(url.hostname.replace(/^\[|\]$/g,'')) || !url.hostname.includes('.') || /(^|\.)(localhost|local|internal|test)$/i.test(url.hostname)) throw new Error();
  } catch { throw new BadRequestException('Ảnh phải là URL HTTPS công khai hợp lệ.'); }
  for(const [key,value] of Object.entries(answers)) {
    if(!['categoryId','targetId','serviceId'].includes(key) || typeof value!=='string' || !value || value.length>100)
      throw new BadRequestException('Câu trả lời không hợp lệ');
  }
  if(answers.serviceId && !answers.targetId) throw new BadRequestException('Vui lòng xác nhận đối tượng trước');
}

```

`server/src/modules/ai01-review/ai01-review.controller.js` — VERIFIED_CODE

```javascript
import { datasetStorage, datasetLimits, datasetFileFilter } from './dataset-upload';
import { DatasetOptionsDto } from './dto/dataset-options.dto';
import { Ai01AuthConfigurationGuard } from './ai01-auth-configuration.guard';
import { Controller, Get, Post, Req, Res, Param, Query, Body, Bind, UseGuards, Dependencies, UseInterceptors, UploadedFile, UploadedFiles, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody, ApiConsumes, ApiResponse } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Ai01ReviewService } from './ai01-review.service';
import { ImportImageDto } from './dto/import-image.dto';
import { ReviewActionDto } from './dto/review-action.dto';
@ApiTags('admin-ai01-review')
@ApiBearerAuth()
@Controller('admin/ai01')
@UseGuards(JwtAuthGuard, Ai01AuthConfigurationGuard)
@Dependencies(Ai01ReviewService)
export class Ai01ReviewController {
  constructor(service) { this.service = service; }
  @Get('access') @ApiOperation({ summary: 'Vai trò AI của authenticated FixGo principal; không tự cấp quyền' })
  @Bind(Req()) access(req) { return { success: true, data: this.service.access(req.user) }; }
  @Get('data/:operation') @ApiOperation({ summary: 'Đọc dữ liệu AI-01 theo quyền; reviewer chỉ thấy bản của mình' })
  @Bind(Req(), Param('operation'), Query()) async read(req, op, query) { return { success: true, data: await this.service.read(req.user, op, query) }; }
  @Post('actions/:operation') @ApiOperation({ summary: 'Quyết định của user FixGo; gọi approval gate TASK 03C' }) @ApiBody({ type: ReviewActionDto })
  @Bind(Req(), Param('operation'), Body()) async mutate(req, op, body) { return { success: true, data: await this.service.mutate(req.user, op, body) }; }
  @Get('dataset/limits') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Giới hạn nhập dataset hiện hành'})
  @Bind(Req()) datasetLimits(req) { this.service.principal(req.user,'fast_dataset_limits'); return {success:true,data:datasetLimits()}; }
  @Post('dataset/preview') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Kiểm tra ZIP/ảnh và metadata; chỉ staging, chưa nhập vào thư viện'})
  @ApiConsumes('multipart/form-data')
  @ApiBody({schema:{type:'object',properties:{files:{type:'array',items:{type:'string',format:'binary'}},categoryId:{type:'string'},targetId:{type:'string'},sourceType:{type:'string'},sourceReference:{type:'string'},rightsType:{type:'string'},rightsEvidence:{type:'string'},groupKey:{type:'string'},generatorTool:{type:'string'},generatedAt:{type:'string'},prompt:{type:'string'},datasetName:{type:'string'},developmentOnly:{type:'boolean'},classMapping:{type:'string',description:'JSON map class ID → {kind,label}'}}}})
  @ApiResponse({status:201,description:'Bản xem trước theo từng ảnh; chưa xác nhận nhãn'})
  @ApiResponse({status:413,description:'Vượt giới hạn upload, ZIP hoặc số ảnh'})
  @UseInterceptors(FilesInterceptor('files',500,{storage:datasetStorage,limits:{fileSize:datasetLimits().maxUploadBytes,files:500,fields:16,fieldSize:64000,parts:516},fileFilter:datasetFileFilter}))
  @Bind(Req(),UploadedFiles(),Body()) async datasetPreview(req,files,body) { return {success:true,data:await this.service.previewDataset(req.user,files,body)}; }
  @Get('dataset/batches/:batchId') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Khôi phục tiến trình nhập dataset của chính Admin'})
  @Bind(Req(),Param('batchId')) async datasetStatus(req,id) { return {success:true,data:await this.service.datasetOperation(req.user,'status',id)}; }
  @Post('dataset/batches/:batchId/validate') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Kiểm tra lại class mapping/danh mục trước khi xác nhận nhập'}) @ApiBody({type:DatasetOptionsDto})
  @Bind(Req(),Param('batchId'),Body()) async datasetValidate(req,id,body) { return {success:true,data:await this.service.datasetOperation(req.user,'validate',id,null,body)}; }
  @Post('dataset/batches/:batchId/items/:itemId') @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Nhập một ảnh đã kiểm tra; gọi tuần tự, idempotent và có thể tiếp tục sau gián đoạn'})
  @Bind(Req(),Param('batchId'),Param('itemId')) async datasetCommit(req,id,item) { return {success:true,data:await this.service.datasetOperation(req.user,'commit',id,item)}; }
  @Post('dataset/images')
  @UseGuards(RolesGuard) @Roles('ADMIN')
  @ApiOperation({summary:'Thêm ảnh phát triển vào vùng dataset riêng; chưa xác nhận nhãn hoặc quyền xuất'})
  @ApiConsumes('multipart/form-data')
  @ApiBody({schema:{type:'object',required:['image','uploadId','categoryId','sourceType','sourceReference','rightsType','rightsEvidence','groupKey','developmentOnly'],properties:{image:{type:'string',format:'binary'},uploadId:{type:'string',format:'uuid'},categoryId:{type:'string',format:'uuid'},targetId:{type:'string'},sourceType:{type:'string',enum:['own_photo','licensed','permission']},sourceReference:{type:'string'},rightsType:{type:'string',enum:['owned','licensed','permission']},rightsEvidence:{type:'string'},groupKey:{type:'string'},developmentOnly:{type:'boolean'}}}})
  @ApiResponse({status:201,description:'Đã nhập hoặc tìm thấy ảnh trùng; ảnh mới còn quarantine'})
  @ApiResponse({status:413,description:'Ảnh tối đa 10 MB'})
  @UseInterceptors(FileInterceptor('image',{storage:memoryStorage(),limits:{fileSize:10*1024*1024,files:1,fields:12,fieldSize:10000,parts:14},fileFilter:(_req,file,cb)=>cb(['image/jpeg','image/png','image/webp'].includes(file.mimetype)?null:new BadRequestException('Chỉ nhận JPG, PNG hoặc WebP.'),true)}))
  @Bind(Req(), UploadedFile(), Body()) async importImage(req,file,body) {
    return {success:true,data:await this.service.importImage(req.user,file,body)};
  }
  @Get('images/:imageId') @ApiOperation({ summary: 'Ảnh pilot có JWT và quyền AI; không trả filesystem path' })
  @Bind(Req(), Param('imageId'), Res()) async image(req, imageId, res) { return this.send(res, await this.service.binary(req.user, 'image', { imageId })); }
  @Get('images/:imageId/related/:memberId') @ApiOperation({ summary: 'Ảnh family chỉ cho điều phối/phân xử' })
  @Bind(Req(), Param('imageId'), Param('memberId'), Res()) async relatedImage(req, imageId, memberId, res) { return this.send(res, await this.service.binary(req.user, 'related_image', { imageId, memberId })); }
  @Get('exports/:file') @ApiOperation({ summary: 'Tải approved artifact đã kiểm hash, chỉ Coordinator' })
  @Bind(Req(), Param('file'), Res()) async download(req, file, res) { return this.send(res, await this.service.binary(req.user, 'download', { file })); }
  @Get('solo/images/:imageId') @ApiOperation({ summary: 'Ảnh chế độ một người; chỉ Admin active' })
  @Bind(Req(), Param('imageId'), Res()) async soloImage(req, imageId, res) { return this.send(res, await this.service.binary(req.user, 'solo_image', { imageId })); }
  @Get('solo/images/:imageId/related/:memberId')
  @Bind(Req(), Param('imageId'), Param('memberId'), Res()) async soloRelated(req, imageId, memberId, res) { return this.send(res, await this.service.binary(req.user, 'solo_related_image', { imageId, memberId })); }
  @Get('solo/exports/:file') @ApiOperation({ summary: 'Bản xuất solo-development; không phải GT độc lập' })
  @Bind(Req(), Param('file'), Res()) async soloDownload(req, file, res) { return this.send(res, await this.service.binary(req.user, 'solo_download', { file })); }
  @Get('fast/images/:imageId') @ApiOperation({ summary: 'Ảnh gán nhãn nhanh phát triển; chỉ Admin active' })
  @Bind(Req(), Param('imageId'), Res()) async fastImage(req, imageId, res) { return this.send(res, await this.service.binary(req.user, 'fast_image', { imageId })); }
  @Get('fast/exports/:file') @ApiOperation({ summary: 'Tải solo-development đã kiểm hash và audit; chỉ Admin chủ bản xuất' })
  @Bind(Req(), Param('file'), Res()) async fastDownload(req, file, res) { return this.send(res, await this.service.binary(req.user, 'fast_download', { file })); }
  @Get('fast/quality/images/:imageId') @ApiOperation({ summary: 'Ảnh bản sao quality cho Admin sửa bbox; không sửa raw' })
  @Bind(Req(), Param('imageId'), Res()) async qualityImage(req, imageId, res) { return this.send(res, await this.service.binary(req.user, 'fast_quality_image', { imageId })); }
  send(res, output) {
    res.setHeader('Content-Type', output.contentType); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff');
    if (output.filename) res.setHeader('Content-Disposition', `attachment; filename="${output.filename}"`);
    return res.send(Buffer.from(output.binary, 'base64'));
  }
}

```

AI01 data/actions có operation dispatch động; exact per-operation response không có một DTO/schema chung. Các nhánh service và permission riêng cần được kiểm khi lựa chọn tái sử dụng, NOT VERIFIED runtime trong khảo sát. Các endpoint review/import/export không phải Customer scan analysis history.



`server/src/modules/ai01-review/dto/ai01-permission.dto.js` — VERIFIED_CODE

```javascript
import { IsUUID, IsString, IsBoolean, IsIn, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { AI01_ROLES } from '../ai01-policy';
export class RevokeAi01PermissionDto {
  @ApiProperty({type:String,description:'User FixGo đích; actor luôn lấy từ JWT'}) @IsUUID() targetUserId;
  @ApiProperty({type:String,description:'Lý do cấp/thu hồi quyền'}) @IsString() @MinLength(5) @MaxLength(2000) reason;
  @ApiProperty({type:String,description:'Revision policy người quản trị đã đọc'}) @Matches(/^[a-f0-9]{64}$/) expectedRevision;
}
export class GrantAi01PermissionDto extends RevokeAi01PermissionDto {
  @ApiProperty({type:String,enum:AI01_ROLES}) @IsIn(AI01_ROLES) role;
  @ApiProperty({type:Boolean,description:'Chuyên môn đã được người quản trị xác minh'}) @IsBoolean() expert;
}

```



`server/src/modules/ai01-review/dto/dataset-options.dto.js` — VERIFIED_CODE

```javascript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsIn, IsUUID, IsOptional, MaxLength, IsBoolean, Equals, IsObject, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';
export class DatasetOptionsDto {
 @ApiPropertyOptional({type:String,enum:['auto','csv','jsonl']}) @IsIn(['auto','csv','jsonl']) metadataSource='auto';
 @ApiPropertyOptional({type:String,format:'uuid'}) @ValidateIf((_o,v)=>v!=='' && v!==undefined) @IsUUID() categoryId='';
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(100) targetId='';
 @ApiPropertyOptional({type:String,enum:['','roboflow','own_photo','licensed','permission','synthetic_ai']}) @IsIn(['','roboflow','own_photo','licensed','permission','synthetic_ai']) sourceType='';
 @ApiPropertyOptional({type:String}) @IsString() @MaxLength(3000) sourceReference='';
 @ApiPropertyOptional({type:String,enum:['','owned','licensed','permission']}) @IsIn(['','owned','licensed','permission']) rightsType='';
 @ApiPropertyOptional({type:String}) @IsString() @MaxLength(3000) rightsEvidence='';
 @ApiPropertyOptional({type:String}) @IsString() @MaxLength(200) groupKey='';
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(200) generatorTool='';
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(40) generatedAt='';
 @ApiPropertyOptional({type:String}) @IsOptional() @IsString() @MaxLength(10000) prompt='';
 @ApiPropertyOptional({type:String,description:'Tên dataset hiển thị'}) @IsOptional() @IsString() @MaxLength(200) datasetName='';
 @ApiPropertyOptional({type:'object',additionalProperties:{type:'object',required:['kind','label'],properties:{kind:{type:'string',enum:['object','sign']},label:{type:'string'}}},description:'Mapping class YOLO sang kind object/sign và ID taxonomy/code dấu hiệu'})
 @IsOptional() @Transform(({value})=>{if(typeof value!=='string')return value;try{return JSON.parse(value);}catch{return value;}}) @IsObject() classMapping={};
 @ApiProperty({type:Boolean}) @Transform(({value})=>value==='true'?true:value==='false'?false:value) @IsBoolean() @Equals(true) developmentOnly;
}

```



`server/src/modules/ai01-review/dto/import-image.dto.js` — VERIFIED_CODE

```javascript
import {IsString,IsIn,IsUUID,MaxLength,MinLength,IsBoolean,Equals,IsOptional} from 'class-validator';
import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import {Transform} from 'class-transformer';
export class ImportImageDto {
 @ApiProperty() @IsUUID() uploadId;
 @ApiProperty() @IsUUID() categoryId;
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) targetId='';
 @ApiProperty({enum:['own_photo','licensed','permission']}) @IsIn(['own_photo','licensed','permission']) sourceType;
 @ApiProperty() @IsString() @MinLength(3) @MaxLength(3000) sourceReference;
 @ApiProperty({enum:['owned','licensed','permission']}) @IsIn(['owned','licensed','permission']) rightsType;
 @ApiProperty() @IsString() @MinLength(3) @MaxLength(3000) rightsEvidence;
 @ApiProperty({description:'Mã cùng thiết bị/phiên chụp; dùng chung cho các ảnh liên quan'}) @IsString() @MinLength(3) @MaxLength(200) groupKey;
 @ApiProperty({description:'Xác nhận ảnh phát triển, không thuộc bộ test/benchmark độc lập'})
 @Transform(({value})=>value==='true'?true:value==='false'?false:value) @IsBoolean() @Equals(true) developmentOnly;
}

```



`server/src/modules/ai01-review/dto/label-browser-query.dto.js` — VERIFIED_CODE

```javascript
import { Type } from 'class-transformer';
import { IsOptional, IsString, MaxLength, IsInt, Min, Max, IsIn, IsUUID, Matches } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class LabelBrowserQueryDto {
  @ApiPropertyOptional({default:1}) @Type(()=>Number) @IsInt() @Min(1) @Max(100000)
  page = 1;
  @ApiPropertyOptional({default:12,maximum:50}) @Type(()=>Number) @IsInt() @Min(1) @Max(50)
  pageSize = 12;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100)
  q;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  category;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  target;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  status;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  dataset;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  sourceLabel;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  sourceType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  sign;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  labelType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  quality;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  bbox;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  imageType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  duplicate;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  queue;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  priority;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  usage;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160)
  quick;
  @ApiPropertyOptional({enum:['id','status','priority']}) @IsOptional() @IsIn(['id','status','priority'])
  sort;
  @ApiPropertyOptional({enum:['asc','desc']}) @IsOptional() @IsIn(['asc','desc'])
  direction;
  @ApiPropertyOptional() @IsOptional() @IsUUID()
  queueId;
  @ApiPropertyOptional() @IsOptional() @Matches(/^img-\d{5}$/)
  imageId;
  @ApiPropertyOptional({enum:['next','previous']}) @IsOptional() @IsIn(['next','previous'])
  move;
}

```



`server/src/modules/ai01-review/dto/review-action.dto.js` — VERIFIED_CODE

```javascript
import { IsObject, IsDefined } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class ReviewActionDto {
  @ApiProperty({ description: 'Nội dung quyết định review; danh tính lấy từ JWT, không chấp nhận reviewerId/role.', type: Object })
  @IsDefined({ message: 'Cần nội dung quyết định review.' })
  @IsObject({ message: 'Nội dung quyết định phải là object.' })
  payload;
}

```

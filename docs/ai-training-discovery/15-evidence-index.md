    # Evidence index

    Khảo sát 05/12/2026 Asia/Ho_Chi_Minh; working tree branch vanvi-update.

    Trạng thái: VERIFIED_CODE=source; VERIFIED_DATABASE=DB; VERIFIED_RUNTIME=thực thi; VERIFIED_EXTERNAL=nguồn ngoài; INFERRED=suy luận; PROPOSED=đề xuất; UNKNOWN=chưa xác định; NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

    ## Runtime/database evidence

    | File | Proves | Status |
    |---|---|---|
    | object-catalog.json | DB name/version/schema,full70objects693services,actual columns | VERIFIED_DATABASE;training assessment PROPOSED |
    | database-evidence.json | READ ONLY=on,actual PK/FK/unique/extensions | VERIFIED_DATABASE |
    | runtime-evidence.json | GET health/catalog/public catalog/OpenAPI actual responses | VERIFIED_RUNTIME |
    | environment-report.json | lscpu,meminfo,df,package versions,CUDA/XPU | VERIFIED_RUNTIME |
    | network-evidence.json | workspace Universe403/API200,key presence boolean | VERIFIED_RUNTIME |
    | dataset-local-evidence.json | 1200images654unique210cross-split hashgroups | VERIFIED_RUNTIME |
    | test-results.json | 15selected tests PASS,no training | VERIFIED_RUNTIME |
    | model-inventory.json | existing model paths,bytes,classes,safe metadata | VERIFIED_RUNTIME |
    | object-model-mapping.json | full UUID/slug/effective prompts/visual exclusions | VERIFIED_CODE |
    | dataset-candidates.json | four primary metadata sources,all70target disposition | VERIFIED_EXTERNAL/INFERRED/UNKNOWN |
    | workspace-status.txt | changed/untracked workspace snapshot | VERIFIED_RUNTIME |

    ## Source file:line / symbol index

    Line numbers refer working tree during survey,may change as user edits. Environment/credentials not included.

    | File | Line | Symbol/declaration | Status |
    |---|---|---|---|
    | server/prisma/schema.prisma | 12 | model User { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 43 | model CustomerProfile { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 59 | model WorkerProfile { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 104 | model Address { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 123 | model ServiceCategory { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 145 | model ServiceTarget { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 164 | model Service { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 189 | model WorkerService { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 233 | model WorkerServiceAudit { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 250 | model Order { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 306 | model OrderStatusHistory { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 319 | model OrderImage { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 337 | model FaceProfile { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 351 | model FaceVerification { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 365 | model AIAnalysis { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 380 | model Payment { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 399 | model CommissionRecord { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 414 | model WorkerWallet { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 425 | model Wallet { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 440 | model WalletTransaction { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 463 | model Review { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 479 | model SystemSetting { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 501 | model Voucher { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 522 | model spatial_ref_sys { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 592 | model RegistrationProof { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 605 | model BiometricState { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 618 | model BiometricReview { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 640 | model BiometricTemplate { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 663 | model BiometricSession { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 698 | model BiometricProof { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 727 | model BiometricAudit { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 752 | model Symptom { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 776 | model SymptomService { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 796 | model SymptomCatalogAudit { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 834 | model SupportTicket { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 872 | model SupportMessage { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 889 | model SupportAttachment { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 907 | model SupportTicketHistory { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 923 | model Bank { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 937 | model WorkerBankAccount { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 960 | model WorkerBankAccountVersion { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 995 | model BankAccountAudit { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 1021 | model BankAccountIdentity { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 1033 | model BankAccountActionRequest { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 1044 | model BankAccountEvidence { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 1075 | model Feedback { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 1100 | model PlatformBankAccount { | VERIFIED_CODE |
    | server/prisma/schema.prisma | 1117 | model WorkerWalletRequest { | VERIFIED_CODE |
    | server/src/main.js | 15 | app.setGlobalPrefix('api'); | VERIFIED_CODE |
    | server/src/infrastructure/database/prisma.service.js | 5 | export class PrismaService extends PrismaClient { | VERIFIED_CODE |
    | server/src/infrastructure/database/prisma.service.js | 6 | async onModuleInit() { | VERIFIED_CODE |
    | server/src/infrastructure/database/prisma.service.js | 10 | async onModuleDestroy() { | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 14 | @Controller() | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 16 | export class ServicesController { | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 17 | constructor(servicesService) { | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 21 | @Get('service-categories') | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 26 | async getCategories() { | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 30 | @Get('service-categories/tree') | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 35 | async getCategoryTree() { | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 39 | @Get('service-targets') | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 46 | async getTargets(categoryId) { | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 50 | @Get('services') | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 61 | async getServices(categoryId, targetId, query) { | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 65 | @Get('services/:id') | VERIFIED_CODE |
    | server/src/modules/services/services.controller.js | 69 | async getServiceById(id) { | VERIFIED_CODE |
    | server/src/modules/services/services.service.js | 7 | export class ServicesService { | VERIFIED_CODE |
    | server/src/modules/services/services.service.js | 8 | constructor(prisma) { | VERIFIED_CODE |
    | server/src/modules/services/services.service.js | 12 | async getCategories() { | VERIFIED_CODE |
    | server/src/modules/services/services.service.js | 24 | async getCategoryTree() { | VERIFIED_CODE |
    | server/src/modules/services/services.service.js | 43 | async getTargets(categoryId) { | VERIFIED_CODE |
    | server/src/modules/services/services.service.js | 59 | async getServices(categoryId, targetId, query = {}) { | VERIFIED_CODE |
    | server/src/modules/services/services.service.js | 88 | async getServiceById(id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 56 | @Controller('orders') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 58 | export class OrdersController { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 59 | constructor(ordersService, afterMedia) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 68 | @Post('diagnose') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 80 | async diagnose(req, diagnoseDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 88 | @Post('diagnose-upload') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 94 | async diagnoseUpload(req, file, body) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 114 | @Post() | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 131 | async createOrder(req, createOrderDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 138 | @Get() | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 155 | async getMyOrders(req, query) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 166 | @Get('worker/offers') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 171 | async getWorkerOffers(req) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 175 | @Get('worker/current') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 182 | async getCurrentWorkerOrder(req) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 189 | @Get(':id') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 199 | async getOrderById(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 222 | async cancelOrder(req, id, cancelDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 235 | @Post(':id/match') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 247 | async matchNearbyWorkers(req, id, radiusKm) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 254 | @Post(':id/accept') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 274 | async acceptOrderPost(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 286 | async acceptOrder(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 294 | @Post(':id/face-verify') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 311 | async verifyFace(req, id, faceVerifyDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 319 | @Post(':id/face-verify-upload') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 327 | async verifyFaceUpload(req, id, file) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 349 | async updateStatus(req, id, updateStatusDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 360 | @Post(':id/before-media') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 372 | async uploadBeforeMedia(req, id, file) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 376 | @Post(':id/after-media') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 387 | async uploadAfterMedia(req, id, file) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 391 | @Post(':id/images') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 401 | async uploadImage(req, id, uploadDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 408 | @Post(':id/verify-completion') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 423 | async verifyCompletion(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 430 | @Post(':id/accept-completion') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 446 | async acceptCompletion(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 453 | @Post(':id/dispute') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 467 | async disputeOrder(req, id, disputeDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 474 | @Post(':id/pay') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 491 | async payOrder(req, id, body) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 499 | @Post(':id/review') | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 513 | async reviewOrder(req, id, reviewDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 537 | async adjustPrice(req, id, adjustPriceDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 558 | async scheduleOrder(req, id, scheduledAt) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 571 | async markArriving(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 579 | async markArrived(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 587 | async startWork(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 597 | async finishWork(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 605 | async confirmCompletion(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.controller.js | 613 | async completePayment(req, id) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 54 | export class OrdersService { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 55 | constructor( | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 92 | expandSearch(orderId, fromKm, toKm) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 100 | async diagnose(userId, diagnoseDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 107 | async createOrder(userId, createOrderDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 246 | async getOrderById(orderId, userId, userRole) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 306 | async getMyOrders(userId, userRole, query = {}) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 385 | async cancelOrder(orderId, userId, userRole, reason = 'Hủy theo yêu cầu') { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 391 | async getWorkerOffers(userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 395 | async matchNearbyWorkers(orderId, radiusKm = 5, minRadiusKm = 0) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 487 | async acceptOrder(orderId, workerUserId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 499 | async verifyFace(orderId, workerUserId, faceVerifyDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 521 | async updateStatus(orderId, workerUserId, dto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 525 | async uploadImage(orderId, uploadDto, userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 561 | async verifyCompletion(orderId, userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 617 | async acceptCompletion(orderId, userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 624 | async disputeOrder(orderId, userId, dto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 629 | async processPayment(orderId, userId, method) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 633 | async reviewOrder(orderId, customerUserId, reviewDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 711 | async adjustPrice(orderId, userId, userRole, adjustPriceDto) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 864 | async scheduleOrder(orderId, userId, scheduledAt) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 870 | async getCurrentWorkerOrder(userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 880 | async markArriving(orderId, userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 884 | async markArrived(orderId, userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 888 | async startWork(orderId, userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 892 | async finishWork(orderId, userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 898 | async confirmCompletion(orderId, userId) { | VERIFIED_CODE |
    | server/src/modules/orders/orders.service.js | 902 | async completePayment(orderId, userId) { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-resolver.js | 7 | export async function resolveDiagnosis(prisma, aiClient, input) { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-resolver.js | 8 | validateDiagnosisInput(input); | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-input-validator.js | 4 | export function validateDiagnosisInput(input) { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-input-validator.js | 13 | for(const [key,value] of Object.entries(answers)) { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-input-validator.js | 17 | if(answers.serviceId && !answers.targetId) throw new BadRequestException('Vui lòng xác nhận đối tượng trước'); | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 13 | const MAX_BYTES = 10 * 1024 * 1024; | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 14 | export function validateDiagnosisImage(buffer, mime) { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 36 | export function mapDiagnosisUploadError(error) { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 65 | export class DiagnosisImageStorage { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 66 | constructor(storage = incidentStorage) { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 116 | if (bytes <= MAX_BYTES) chunks.push(chunk); | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js | 141 | limits: { fileSize: MAX_BYTES, files: 1 }, | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/crop-focus-image.js | 30 | export function parseFocusBox(raw) { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/crop-focus-image.js | 51 | export function cropBufferToFocus(buffer, mime, rawFocusBox) { | VERIFIED_CODE |
    | server/src/modules/orders/diagnosis/service-pricing.js | 1 | export function formatPriceRange(min, max, unit = 'lần') { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 8 | export class FastApiAiClient { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 9 | constructor(configService) { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 26 | async diagnoseIncident(imageUrl, description = '', requestId) { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 52 | async compareBeforeAfter(beforeImageUrl, afterImageUrl) { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 66 | async verifyFace(workerId, selfieUrl, idCardImageUrl = '') { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 85 | async verifyFaceTemplate({ workerId, sessionId, photo, templateEmbedding, templateVersion, modelVersion }) { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 110 | async faceCapabilities() { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 135 | async enrollFaceTemplate({ workerId, sessionId, photo, templateVersion, modelVersion }) { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 164 | async analyzeIncident(imageUrl, description) { | VERIFIED_CODE |
    | server/src/infrastructure/external/ai/fastapi-ai.client.js | 168 | async analyzeBeforeAfter(beforeImageUrl, afterImageUrl) { | VERIFIED_CODE |
    | server/src/modules/ai/ai.controller.js | 20 | @Controller('ai') | VERIFIED_CODE |
    | server/src/modules/ai/ai.controller.js | 22 | export class AiController { | VERIFIED_CODE |
    | server/src/modules/ai/ai.controller.js | 23 | constructor(aiService) { | VERIFIED_CODE |
    | server/src/modules/ai/ai.controller.js | 27 | @Post('verify-face') | VERIFIED_CODE |
    | server/src/modules/ai/ai.controller.js | 30 | async verifyFace(req, verifyFaceDto) { | VERIFIED_CODE |
    | server/src/modules/ai/ai.controller.js | 38 | @Post('analyze-before-after') | VERIFIED_CODE |
    | server/src/modules/ai/ai.controller.js | 41 | async analyzeBeforeAfter(analyzeDto) { | VERIFIED_CODE |
    | server/src/modules/ai/ai.controller.js | 49 | @Post('analyze-incident') | VERIFIED_CODE |
    | server/src/modules/ai/ai.controller.js | 52 | async analyzeIncident(incidentDto) { | VERIFIED_CODE |
    | server/src/modules/ai/ai.service.js | 7 | export class AiService { | VERIFIED_CODE |
    | server/src/modules/ai/ai.service.js | 8 | constructor(fastApiAiClient, prisma) { | VERIFIED_CODE |
    | server/src/modules/ai/ai.service.js | 13 | async verifyFace(workerUserId, faceImageUrl, idCardImageUrl) { | VERIFIED_CODE |
    | server/src/modules/ai/ai.service.js | 18 | async analyzeBeforeAfter(orderId, beforeImageUrl, afterImageUrl) { | VERIFIED_CODE |
    | server/src/modules/ai/ai.service.js | 37 | async analyzeIncident(orderId, imageUrl, description) { | VERIFIED_CODE |
    | ai-service/main.py | 78 | def decode_image_to_cv2(image_input: Union[bytes, str, None]) -> Optional[np.ndarray]: | VERIFIED_CODE |
    | ai-service/main.py | 122 | def compute_ssim_opencv(img1: np.ndarray, img2: np.ndarray) -> float: | VERIFIED_CODE |
    | ai-service/main.py | 156 | def compute_hist_correlation(img1: np.ndarray, img2: np.ndarray) -> float: | VERIFIED_CODE |
    | ai-service/main.py | 179 | async def lifespan(app: FastAPI): | VERIFIED_CODE |
    | ai-service/main.py | 274 | class CompareBeforeAfterRequest(BaseModel): | VERIFIED_CODE |
    | ai-service/main.py | 279 | class CompareBeforeAfterResponse(BaseModel): | VERIFIED_CODE |
    | ai-service/main.py | 295 | async def diagnose(request: Request, response: Response, | VERIFIED_CODE |
    | ai-service/main.py | 304 | def analyze_before_after_opencv( | VERIFIED_CODE |
    | ai-service/main.py | 476 | async def compare_before_after( | VERIFIED_CODE |
    | ai-service/main.py | 557 | async def sync_targets(request: Request): | VERIFIED_CODE |
    | ai-service/main.py | 567 | async def health_check(request: Request): | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 16 | def _to_tensor(value): | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 20 | def _embed_prompts(prompts): | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 27 | def fetch_targets_from_backend(): | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 32 | def reload_targets(): | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 49 | def load_clip(): | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 55 | _model=CLIPModel.from_pretrained(MODEL_NAME,local_files_only=True).to('cpu').eval() | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 56 | _processor=CLIPProcessor.from_pretrained(MODEL_NAME,local_files_only=True) | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 66 | def is_ready(): return _model is not None and _processor is not None and _text_features is not None | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 68 | def get_target_embeddings(): return _target_embeddings | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 70 | def _encode_image(image): | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 77 | def predict_clip_full(image_input,category_hint=None): | VERIFIED_CODE |
    | ai-service/clip_classifier.py | 90 | def predict_clip(image_input): | VERIFIED_CODE |
    | ai-service/recommendation/router.py | 7 | from recommendation.scan_images import decode_scan_image,ScanImageError,MAX_BYTES | VERIFIED_CODE |
    | ai-service/recommendation/router.py | 14 | def recognize(app,image): | VERIFIED_CODE |
    | ai-service/recommendation/router.py | 47 | async def diagnose_v2(request:Request,response:Response,file:Optional[UploadFile]=File(None), | VERIFIED_CODE |
    | ai-service/recommendation/router.py | 53 | value=await file.read(MAX_BYTES+1) | VERIFIED_CODE |
    | ai-service/recommendation/router.py | 63 | async def sync_catalog_endpoint(request:Request): | VERIFIED_CODE |
    | ai-service/recommendation/router.py | 74 | async def catalog_status_endpoint(): | VERIFIED_CODE |
    | ai-service/recommendation/router.py | 82 | async def diagnose_debug(request:Request,response:Response,file:Optional[UploadFile]=File(None), | VERIFIED_CODE |
    | ai-service/recommendation/router.py | 96 | def _artifact_sha256(path,mtime_ns=None,size=None): | VERIFIED_CODE |
    | ai-service/recommendation/schemas.py | 4 | class CategoryCandidate(BaseModel): | VERIFIED_CODE |
    | ai-service/recommendation/schemas.py | 11 | class TargetCandidate(BaseModel): | VERIFIED_CODE |
    | ai-service/recommendation/schemas.py | 21 | class DiagnosisV2Request(BaseModel): | VERIFIED_CODE |
    | ai-service/recommendation/schemas.py | 25 | class DiagnosisV2Response(BaseModel): | VERIFIED_CODE |
    | ai-service/recommendation/schemas.py | 43 | class CatalogSyncResponse(BaseModel): | VERIFIED_CODE |
    | ai-service/recommendation/target_matcher.py | 7 | TARGET_MIN_SIMILARITY = .20 | VERIFIED_CODE |
    | ai-service/recommendation/target_matcher.py | 8 | TARGET_MIN_MARGIN = .01 | VERIFIED_CODE |
    | ai-service/recommendation/target_matcher.py | 11 | def is_visual_target(key, meta): | VERIFIED_CODE |
    | ai-service/recommendation/target_matcher.py | 14 | def select_target(candidates, min_margin=TARGET_MIN_MARGIN): | VERIFIED_CODE |
    | ai-service/recommendation/target_matcher.py | 20 | return first if first['similarity'] >= TARGET_MIN_SIMILARITY and margin >= min_margin else None | VERIFIED_CODE |
    | ai-service/recommendation/target_matcher.py | 22 | def match_targets(img_feat, category_slug, targets_dict, target_embeddings, top_k=3, | VERIFIED_CODE |
    | ai-service/recommendation/target_matcher.py | 23 | min_similarity=TARGET_MIN_SIMILARITY, category_scores=None, prior_weight=0.0, negative_similarity=None): | VERIFIED_CODE |
    | ai-service/recommendation/object_prompts.py | 24 | NON_VISUAL = frozenset({'kiem-tra-khao-sat-su-co-dien', 'he-thong-dien-toan-nha', | VERIFIED_CODE |
    | ai-service/recommendation/object_prompts.py | 48 | def prompts_for(slug, meta): | VERIFIED_CODE |
    | ai-service/recommendation/object_prompts.py | 76 | def target_kind(slug, category): | VERIFIED_CODE |
    | ai-service/recommendation/catalog_manager.py | 23 | def get_catalog_state() -> Dict[str, Any]: | VERIFIED_CODE |
    | ai-service/recommendation/catalog_manager.py | 28 | def load_targets_from_backend() -> Dict[str, Dict[str, Any]]: | VERIFIED_CODE |
    | ai-service/recommendation/catalog_manager.py | 51 | def sync_catalog(embed_func=None) -> Dict[str, Any]: | VERIFIED_CODE |
    | ai-service/recommendation/catalog_manager.py | 87 | def publish_catalog_snapshot(targets, embeddings, source): | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 14 | MAX_BYTES=10*1024*1024 | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 15 | MAX_PIXELS=16_000_000 | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 17 | class ScanImageError(ValueError): pass | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 19 | def validate_url(url): | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 33 | def fetch_image(url): | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 46 | if response.getheader('Content-Length') and int(response.getheader('Content-Length'))>MAX_BYTES:raise ScanImageError('IMAGE_TOO_LARGE') | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 52 | chunk=response.read1(min(65536,MAX_BYTES+1-size)) | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 55 | if size>MAX_BYTES:raise ScanImageError('IMAGE_TOO_LARGE') | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 61 | def decode_scan_image(value, content_type=None): | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 64 | if not raw or len(raw)>MAX_BYTES:raise ScanImageError('IMAGE_SIZE_INVALID') | VERIFIED_CODE |
    | ai-service/recommendation/scan_images.py | 69 | if image.width*image.height>MAX_PIXELS or min(image.size)<32:raise ScanImageError('IMAGE_DIMENSIONS_INVALID') | VERIFIED_CODE |
    | ai-service/recommendation/visual_detector.py | 10 | def empty(status='disabled'): | VERIFIED_CODE |
    | ai-service/recommendation/visual_detector.py | 14 | def valid_box(box): | VERIFIED_CODE |
    | ai-service/recommendation/visual_detector.py | 20 | def containment(sign, obj): | VERIFIED_CODE |
    | ai-service/recommendation/visual_detector.py | 26 | class VisualDetector: | VERIFIED_CODE |
    | ai-service/recommendation/visual_detector.py | 54 | def load_visual_detector(): | VERIFIED_CODE |
    | ai-service/recommendation/visual_detector.py | 84 | def analyze_visual(image, detector, enabled=None): | VERIFIED_CODE |
    | ai-service/training/train.py | 27 | def train_model(epochs: int = 15, imgsz: int = 224, batch: int = 16, lr0: float = 0.01): | VERIFIED_CODE |
    | ai-service/training/prepare_dataset.py | 70 | def generate_class_images(cls_key: str, count: int, output_dir: Path): | VERIFIED_CODE |
    | ai-service/training/prepare_dataset.py | 146 | def build_dataset(): | VERIFIED_CODE |
    | ai-service/training/visual_service_training.py | 15 | def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest() | VERIFIED_CODE |
    | ai-service/training/visual_service_training.py | 17 | def read_journal(state): | VERIFIED_CODE |
    | ai-service/training/visual_service_training.py | 32 | def pinned(folder, name, pins): | VERIFIED_CODE |
    | ai-service/training/visual_service_training.py | 38 | def audit(state, export=None): | VERIFIED_CODE |
    | ai-service/training/visual_service_training.py | 71 | def read_import_journal(state): | VERIFIED_CODE |
    | ai-service/training/visual_service_training.py | 82 | def imported_source(state,record,imports): | VERIFIED_CODE |
    | ai-service/training/visual_service_training.py | 95 | def prepare_trial(state, export, raw, target_slug, signs, out): | VERIFIED_CODE |
    | ai-service/training/visual_service_training.py | 164 | def main(): | VERIFIED_CODE |
    | server/scripts/ai01/train_prepared.py | 13 | def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest() | VERIFIED_CODE |
    | server/scripts/ai01/train_prepared.py | 16 | def validate(root, raw): | VERIFIED_CODE |
    | server/scripts/ai01/train_prepared.py | 83 | def main(): | VERIFIED_CODE |
    | customer-app/src/features/home/screens/HomeScreen.tsx | 83 | useFocusEffect( | VERIFIED_CODE |
    | customer-app/src/features/home/screens/HomeScreen.tsx | 208 | const handleConfirmAiBooking = (diagnosis: AiDiagnosisResponse) => { | VERIFIED_CODE |
    | customer-app/src/features/home/hooks/useAiScanFlow.ts | 16 | export function useAiScanFlow(visible: boolean, onClose: () => void) { | VERIFIED_CODE |
    | customer-app/src/features/home/hooks/useAiScanFlow.ts | 24 | useEffect(() => { | VERIFIED_CODE |
    | customer-app/src/features/home/hooks/useAiScanFlow.ts | 29 | useEffect(() => { | VERIFIED_CODE |
    | customer-app/src/features/home/components/AiScanModal.tsx | 31 | useEffect(() => { | VERIFIED_CODE |
    | customer-app/src/features/home/components/ai-scan/AiScanResultStep.tsx | 19 | export function AiScanResultStep({ | VERIFIED_CODE |
    | customer-app/src/components/diagnosis/DiagnosisChoices.jsx | 15 | useEffect(()=>{generation.current+=1;locked.current=false;setBusy(false);setError('');return()=>{generation.current+=1;};},[imageUrl]); | VERIFIED_CODE |
    | customer-app/src/components/diagnosis/DiagnosisChoices.jsx | 16 | useEffect(()=>{let active=true;if(!result?.availableCategories?.length) catalogService.getCategories().then(v=>{if(active)setCategories(v);}).catch(()=>{if(active)setError('Không tải được danh mục. Vui lòng thử lại.');});return()=>{active=f | VERIFIED_CODE |
    | customer-app/src/services/api/aiService.ts | 28 | export async function diagnoseIssueImage( | VERIFIED_CODE |
    | customer-app/src/features/booking/services/bookingService.js | 14 | async createBooking(payload) { | VERIFIED_CODE |
    | customer-app/src/features/booking/services/bookingService.js | 59 | async cancelBooking(orderId) { | VERIFIED_CODE |
    | customer-app/src/features/booking/services/bookingService.js | 74 | async getAvailableServices(categoryId, targetId) { | VERIFIED_CODE |
    | customer-app/src/features/booking/services/bookingService.js | 92 | async uploadEvidencePhoto(orderId, imageUri) { | VERIFIED_CODE |
    | customer-app/src/features/booking/hooks/useBooking.js | 20 | export function useBooking(initialService = null, context = {}) { | VERIFIED_CODE |
    | customer-app/src/features/booking/hooks/useBooking.js | 96 | useEffect(() => { | VERIFIED_CODE |
    | customer-app/src/features/booking/hooks/useBooking.js | 107 | useEffect(() => { | VERIFIED_CODE |
    | customer-app/src/features/booking/hooks/useBooking.js | 120 | useEffect(() => { | VERIFIED_CODE |
    | scripts/start-usb-ai.cjs | 7 | readFileSync(resolve(root, "server/.env")), | VERIFIED_CODE |
    | scripts/start-usb-ai.cjs | 15 | resolve(root, "ai-service/.venv/bin/python"), | VERIFIED_CODE |
    | scripts/ai-data-02/multiservice_data.py | 10 | def sha(data):return hashlib.sha256(data).hexdigest() | VERIFIED_CODE |
    | scripts/ai-data-02/multiservice_data.py | 11 | def parse_annotation(line,names): | VERIFIED_CODE |
    | scripts/ai-data-02/multiservice_data.py | 25 | def main(): | VERIFIED_CODE |

    ## Primary external sources

    - [Official Roboflow CLI](https://github.com/roboflow/roboflow-python/blob/main/CLI-COMMANDS.md): Universe search/version download.
    - [Official SDK examples](https://supervision.roboflow.com/0.30.9/how_to/process_datasets/): version download YOLO.
    - [AIRv1](https://universe.roboflow.com/sut-nzvsb/air-conditioner-q7pxp/dataset/1),[OUTLET](https://universe.roboflow.com/outletv2/outlet-4xvv4),[Plumbing](https://universe.roboflow.com/plumbing-msfqf/plumbing-2rlki),[Indoor](https://universe.roboflow.com/cse498r-je3ip/indoor-object-detection-hgdil): source metadata checked via web,no images downloaded.

    ## Methods and boundaries

    DB Prisma transactions SET TRANSACTION READ ONLY;catalog and metadata only,no user records. Model stat/ZIP/pickletools opcode,no unpickle or new model loading. Existing image hashes local. Runtime GET public/catalog/health/OpenAPI only.15unit cases use mocks/tensor/PIL fixtures. No migrations/train/download/install/commit/push;report files only written. Existing working changes preserved. Earlier audit docs used only navigation,not runtime evidence.


    ## Danh sách file đầu ra

    - `docs/ai-training-discovery/00-executive-summary.md`
    - `docs/ai-training-discovery/01-project-structure-and-stack.md`
    - `docs/ai-training-discovery/02-database-schema.md`
    - `docs/ai-training-discovery/03-object-catalog.md`
    - `docs/ai-training-discovery/04-current-ai-architecture.md`
    - `docs/ai-training-discovery/05-current-model-inventory.md`
    - `docs/ai-training-discovery/06-service-recommendation.md`
    - `docs/ai-training-discovery/07-api-contracts.md`
    - `docs/ai-training-discovery/08-customer-app-flow.md`
    - `docs/ai-training-discovery/09-existing-dataset-and-training.md`
    - `docs/ai-training-discovery/10-training-environment.md`
    - `docs/ai-training-discovery/11-roboflow-dataset-discovery.md`
    - `docs/ai-training-discovery/12-testing-inventory.md`
    - `docs/ai-training-discovery/13-gap-analysis.md`
    - `docs/ai-training-discovery/14-blockers-and-open-questions.md`
    - `docs/ai-training-discovery/15-evidence-index.md`
    - `docs/ai-training-discovery/MASTER-DISCOVERY-REPORT.md`
    - `docs/ai-training-discovery/database-evidence.json`
    - `docs/ai-training-discovery/dataset-candidates.json`
    - `docs/ai-training-discovery/dataset-local-evidence.json`
    - `docs/ai-training-discovery/environment-report.json`
    - `docs/ai-training-discovery/model-inventory.json`
    - `docs/ai-training-discovery/network-evidence.json`
    - `docs/ai-training-discovery/object-catalog.json`
    - `docs/ai-training-discovery/object-model-mapping.json`
    - `docs/ai-training-discovery/runtime-evidence.json`
    - `docs/ai-training-discovery/test-results.json`
    - `docs/ai-training-discovery/workspace-status.txt`

    Bộ yêu cầu có đủ17Markdown và5JSON chính. Evidence bổ sung gồm5JSON vàworkspace-status.txt.

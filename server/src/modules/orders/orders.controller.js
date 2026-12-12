// sizefile-exception: Existing OrdersController exceeds line limit; scoped edit updates accept-completion docs.
import { DirectPaymentDto } from '../worker-wallet/dto/wallet.dto';
import { validateInput } from '../support/domain/validate-input';
import { OrderAfterMediaService } from './order-after-media.service';
import { memoryStorage } from 'multer';
import { OrderBeforeMediaGuard } from './order-before-media.guard';
import { DiagnosisUploadInterceptor } from './diagnosis/diagnosis-upload.interceptor';
import { FaceCaptureBlockedGuard } from '../workers/face/face-capture-blocked.guard';
import { OrderAccessGuard } from './order-access.guard';
import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
  Bind,
  Dependencies,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { workerFaceStorage } from '../../config/cloudinary.config';
import {
  ApiConsumes,
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CreateOrderDto } from './dto/create-order.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { DiagnoseOrderDto } from './dto/diagnose-order.dto';
import { FaceVerifyDto } from './dto/face-verify.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UploadOrderImageDto } from './dto/upload-order-image.dto';
import { DisputeOrderDto } from './dto/dispute-order.dto';
import { ReviewOrderDto } from './dto/review-order.dto';
import { AdjustPriceDto } from './dto/adjust-price.dto';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
@Dependencies(OrdersService, OrderAfterMediaService)
export class OrdersController {
  constructor(ordersService, afterMedia) {
    this.afterMedia = afterMedia;
    this.ordersService = ordersService;
  }

  /**
   * 1. POST /orders/diagnose: Upload ảnh sự cố, gọi AI service, trả về gợi ý category + confidence + khoảng giá ước tính
   */
  @Public()
  @Post('diagnose')
  @ApiOperation({
    summary:
      'Chẩn đoán sự cố qua AI (Upload ảnh -> Trả về gợi ý danh mục, độ tin cậy và ước tính giá)',
  })
  @ApiBody({ type: DiagnoseOrderDto })
  @ApiResponse({ status: 200, description: 'Kết quả phân tích AI thành công' })
  @ApiResponse({
    status: 400,
    description: 'Thiếu imageUrl hoặc dữ liệu không hợp lệ',
  })
  @Bind(Req(), Body())
  async diagnose(req, diagnoseDto) {
    return this.ordersService.diagnose(req.user?.userId || req.user?.id, { ...diagnoseDto, requestId:req.requestId });
  }

  /**
   * 1.1 POST /orders/diagnose-upload: Upload trực tiếp file ảnh chụp từ mobile + description
   */
  @Public()
  @Post('diagnose-upload')
  @UseInterceptors(DiagnosisUploadInterceptor)
  @ApiOperation({
    summary: 'Upload trực tiếp ảnh sự cố từ mobile, lưu Cloudinary và gọi AI chẩn đoán',
  })
  @Bind(Req(), UploadedFile(), Body())
  async diagnoseUpload(req, file, body) {
    const imageUrl = file?.path || file?.secure_url || file?.url;
    if (!imageUrl) {
      throw new BadRequestException('Vui lòng tải lên file ảnh sự cố hợp lệ (jpg, png, webp)');
    }
    const description = body?.description || '';
    let answers = {};
    try { answers = body?.answers ? JSON.parse(body.answers) : {}; }
    catch { throw new BadRequestException('Câu trả lời không hợp lệ'); }
    return this.ordersService.diagnose(req.user?.userId || req.user?.id, {
      imageUrl,
      description,
      answers,
      requestId:req.requestId,
    });
  }

  /**
   * 2. POST /orders: Tạo đơn dịch vụ mới (Khách xác nhận -> status = SEARCHING_WORKER)
   */
  @Post()
  @Roles('CUSTOMER')
  @ApiOperation({
    summary:
      'Tạo đơn dịch vụ mới (Khách hàng xác nhận -> status SEARCHING_WORKER & quét thợ 5km)',
  })
  @ApiBody({ type: CreateOrderDto })
  @ApiResponse({
    status: 201,
    description: 'Tạo đơn thành công, lên lịch BullMQ 3 phút mở rộng bán kính',
  })
  @ApiResponse({
    status: 400,
    description: 'Tọa độ GPS hoặc danh mục không hợp lệ',
  })
  @ApiResponse({ status: 401, description: 'Chưa xác thực JWT' })
  @Bind(Req(), Body())
  async createOrder(req, createOrderDto) {
    return this.ordersService.createOrder(req.user.userId, createOrderDto);
  }

  /**
   * 3. GET /orders: Danh sách đơn của user hiện tại (phân trang, filter status)
   */
  @Get()
  @ApiOperation({
    summary:
      'Lấy danh sách đơn hàng của user hiện tại (phân trang, lọc theo status)',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'fromDate', required: false, type: String, description: 'Ngày tạo từ thời điểm ISO 8601 (bao gồm)' })
  @ApiQuery({ name: 'toDate', required: false, type: String, description: 'Ngày tạo trước thời điểm ISO 8601 (không bao gồm)' })
  @ApiQuery({
    name: 'status',
    required: false,
    type: String,
    example: 'SEARCHING_WORKER',
  })
  @ApiResponse({ status: 200, description: 'Danh sách đơn hàng và phân trang' })
  @Bind(Req(), Query())
  async getMyOrders(req, query) {
    return this.ordersService.getMyOrders(
      req.user.userId,
      req.user.role,
      query,
    );
  }

  /**
   * Compatibility: GET /orders/worker/current
   */
  @Get('worker/offers')
  @Roles('WORKER')
  @ApiOperation({ summary: 'Lấy lại đơn phù hợp trong bán kính 5km khi thợ bỏ lỡ thông báo' })
  @ApiResponse({ status: 200, description: 'Đơn đang tìm thợ và còn phù hợp với tài khoản hiện tại' })
  @Bind(Req())
  async getWorkerOffers(req) {
    return { success: true, data: await this.ordersService.getWorkerOffers(req.user.userId) };
  }

  @Get('worker/current')
  @Roles('WORKER')
  @ApiOperation({
    summary: 'Lấy đơn hàng đang nhận/đang thực hiện của kỹ thuật viên',
  })
  @ApiResponse({ status: 200, description: 'Đơn hàng hiện tại hoặc null' })
  @Bind(Req())
  async getCurrentWorkerOrder(req) {
    return this.ordersService.getCurrentWorkerOrder(req.user.userId);
  }

  /**
   * 4. GET /orders/:id: Chi tiết đơn hàng (Khách hoặc thợ liên quan mới xem được)
   */
  @Get(':id')
  @ApiOperation({
    summary:
      'Xem chi tiết đơn hàng (Chỉ khách tạo đơn, thợ được phân công, hoặc Admin)',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiResponse({ status: 200, description: 'Chi tiết đơn hàng đầy đủ' })
  @ApiResponse({ status: 403, description: 'Không có quyền xem đơn hàng này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy đơn hàng' })
  @Bind(Req(), Param('id'))
  async getOrderById(req, id) {
    return this.ordersService.getOrderById(id, req.user.userId, req.user.role);
  }

  /**
   * 5. PATCH /orders/:id/cancel: Khách hoặc thợ được gán hủy đơn, kiểm tra phí theo trạng thái hiện tại
   */
  @Patch(':id/cancel')
  @ApiOperation({
    summary:
      'Khách hàng hoặc thợ hủy đơn (Trước MATCHED: miễn phí; sau khi nhận: phí hủy 20%; chỉ các trạng thái cho phép hủy)',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiBody({ type: CancelOrderDto })
  @ApiResponse({
    status: 200,
    description: 'Hủy đơn thành công kèm phí hủy tính toán',
  })
  @ApiResponse({
    status: 400,
    description: 'Đơn hàng không thể hủy ở trạng thái hiện tại',
  })
  @Bind(Req(), Param('id'), Body())
  async cancelOrder(req, id, cancelDto) {
    return this.ordersService.cancelOrder(
      id,
      req.user.userId,
      req.user.role,
      cancelDto?.reason || 'Hủy theo yêu cầu',
      cancelDto?.expectedCancellationFee,
    );
  }

  /**
   * 6. POST /orders/:id/match: (Internal, gọi từ worker job) Tìm thợ gần nhất theo bán kính
   */
  @Roles('ADMIN')
  @Post(':id/match')
  @ApiOperation({
    summary:
      'Tìm thợ gần nhất theo bán kính GPS (Internal / Delayed Job quét PostGIS & Haversine)',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiQuery({ name: 'radiusKm', required: false, type: Number, example: 5 })
  @ApiResponse({
    status: 200,
    description: 'Danh sách ứng viên kỹ thuật viên sắp xếp theo khoảng cách',
  })
  @Bind(Req(), Param('id'), Query('radiusKm'))
  async matchNearbyWorkers(req, id, radiusKm) {
    return this.ordersService.matchNearbyWorkers(id, radiusKm || 5);
  }

  /**
   * 7. POST /orders/:id/accept: Thợ nhận đơn (Yêu cầu đã faceVerifiedAt trong 24h & Khóa SELECT FOR UPDATE)
   */
  @Post(':id/accept')
  @Roles('WORKER')
  @ApiOperation({
    summary:
      'Kỹ thuật viên nhận đơn (Yêu cầu faceVerifiedAt trong 24h & Khóa bi quan chống Race Condition)',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiResponse({
    status: 200,
    description: 'Nhận đơn thành công -> Chuyển trạng thái MATCHED',
  })
  @ApiResponse({
    status: 400,
    description: 'Chưa xác thực khuôn mặt hoặc xác thực đã quá 24h',
  })
  @ApiResponse({
    status: 409,
    description: 'Đơn đã có kỹ thuật viên khác nhận trước',
  })
  @Bind(Req(), Param('id'))
  async acceptOrderPost(req, id) {
    return this.ordersService.acceptOrder(id, req.user.userId);
  }

  /**
   * Compatibility alias: PATCH /orders/:id/accept
   */
  @Patch(':id/accept')
  @Roles('WORKER')
  @ApiOperation({ summary: 'Kỹ thuật viên nhận đơn (Alias method PATCH)' })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @Bind(Req(), Param('id'))
  async acceptOrder(req, id) {
    return this.ordersService.acceptOrder(id, req.user.userId);
  }

  /**
   * 8. POST /orders/:id/face-verify: Xác thực khuôn mặt thợ trước khi accept (gọi AI service)
   */
  @UseGuards(OrderAccessGuard, FaceCaptureBlockedGuard)
  @Post(':id/face-verify')
  @Roles('WORKER')
  @ApiOperation({
    summary:
      'Xác thực theo đơn: đang khóa intake đến khi có enrollment, PAD và proof',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiBody({ type: FaceVerifyDto })
  @ApiResponse({
    status: 200,
    description: 'Chưa cấp proof theo đơn',
  })
  @ApiResponse({
    status: 400,
    description: 'Khuôn mặt không khớp hoặc ảnh không hợp lệ',
  })
  @Bind(Req(), Param('id'), Body())
  async verifyFace(req, id, faceVerifyDto) {
    return this.ordersService.verifyFace(id, req.user?.userId || req.user?.id, faceVerifyDto);
  }

  /**
   * 8.1 POST /orders/:id/face-verify-upload: Upload trực tiếp ảnh selfie từ mobile
   */
  @UseGuards(OrderAccessGuard, FaceCaptureBlockedGuard)
  @Post(':id/face-verify-upload')
  @Roles('WORKER')
  @UseInterceptors(FileInterceptor('image', { storage: workerFaceStorage, limits: { fileSize: 5 * 1024 * 1024 } }))
  @ApiOperation({
    summary: 'Upload trực tiếp ảnh selfie của thợ từ mobile, lưu Cloudinary và đối chiếu AI',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @Bind(Req(), Param('id'), UploadedFile())
  async verifyFaceUpload(req, id, file) {
    const photoUrl = file?.path || file?.secure_url || file?.url;
    if (!photoUrl) {
      throw new BadRequestException('Vui lòng tải lên ảnh khuôn mặt selfie hợp lệ');
    }
    return this.ordersService.verifyFace(id, req.user?.userId || req.user?.id, { photoUrl });
  }

  /**
   * 9. PATCH /orders/:id/status: Cập nhật trạng thái tiến độ (EN_ROUTE, IN_PROGRESS...)
   */
  @Patch(':id/status')
  @Roles('WORKER')
  @ApiOperation({
    summary:
      'Cập nhật trạng thái tiến trình công việc (WORKER_EN_ROUTE, IN_PROGRESS, AWAITING_ACCEPTANCE)',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiBody({ type: UpdateOrderStatusDto })
  @ApiResponse({ status: 200, description: 'Cập nhật tiến trình thành công' })
  @ApiResponse({ status: 403, description: 'Không phải thợ phụ trách đơn' })
  @Bind(Req(), Param('id'), Body())
  async updateStatus(req, id, updateStatusDto) {
    return this.ordersService.updateStatus(
      id,
      req.user.userId,
      updateStatusDto,
    );
  }

  /**
   * 10. POST /orders/:id/images: Upload ảnh BEFORE/AFTER lên S3, lưu OrderImage
   */
  @Post(':id/before-media')
  @Roles('WORKER')
  @UseGuards(OrderBeforeMediaGuard)
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Lưu bytes ảnh BEFORE sau khi kiểm proof theo đơn; chưa ghi OrderImage' })
  @ApiBody({ schema: { type: 'object', required: ['image'], properties: {
    image: { type: 'string', format: 'binary' },
  } } })
  @ApiResponse({ status: 201, description: 'URL HTTPS do storage xác nhận' })
  @Bind(Req(), Param('id'), UploadedFile())
  async uploadBeforeMedia(req, id, file) {
    return { success: true, data: await this.ordersService.beforeMedia.upload(req.user.userId, id, file) };
  }

  @Post(':id/after-media')
  @Roles('WORKER')
  @UseGuards(OrderAccessGuard)
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Tải ảnh sau khi làm của thợ được phân công; công việc phải đang thực hiện' })
  @ApiBody({ schema: { type: 'object', required: ['image'], properties: { image: { type: 'string', format: 'binary' } } } })
  @ApiResponse({ status: 201, description: 'URL HTTPS ảnh sau khi làm đã lưu trên storage' })
  @ApiResponse({ status: 409, description: 'Công việc không còn ở bước đang thực hiện' })
  @Bind(Req(), Param('id'), UploadedFile())
  async uploadAfterMedia(req, id, file) {
    return { success: true, data: await this.afterMedia.upload(req.user.userId, id, file) };
  }

  @Post(':id/images')
  @ApiOperation({
    summary:
      'Upload và lưu trữ ảnh minh chứng (ISSUE, BEFORE, AFTER) vào OrderImage',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiBody({ type: UploadOrderImageDto })
  @ApiResponse({ status: 201, description: 'Lưu ảnh minh chứng thành công' })
  @ApiResponse({ status: 400, description: 'Loại ảnh không hợp lệ' })
  @Bind(Req(), Param('id'), Body())
  async uploadImage(req, id, uploadDto) {
    return this.ordersService.uploadImage(id, uploadDto, req.user.userId);
  }

  /**
   * 11. POST /orders/:id/verify-completion: Gọi AI so sánh ảnh before/after, trả matchScore
   */
  @Post(':id/verify-completion')
  @ApiOperation({
    summary:
      'Nghiệm thu AI: So sánh ảnh trước (BEFORE) và sau (AFTER) hoàn thành, trả về matchScore',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiResponse({
    status: 200,
    description: 'Kết quả đối soát so sánh AI thành công',
  })
  @ApiResponse({
    status: 400,
    description: 'Thiếu ảnh BEFORE hoặc AFTER để đối soát',
  })
  @Bind(Req(), Param('id'))
  async verifyCompletion(req, id) {
    return this.ordersService.verifyCompletion(id, req.user.userId);
  }

  /**
   * 12. POST /orders/:id/accept-completion: Khách xác nhận nghiệm thu -> status COMPLETED
   */
  @Post(':id/accept-completion')
  @Roles('CUSTOMER')
  @ApiOperation({
    summary:
      'Khách hàng xác nhận nghiệm thu kết quả công việc -> thanh toán trực tiếp & hoàn tất đơn COMPLETED',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiResponse({
    status: 200,
    description: 'Nghiệm thu thành công, đơn hàng đã hoàn tất',
  })
  @ApiResponse({
    status: 403,
    description: 'Chỉ khách tạo đơn mới có quyền nghiệm thu',
  })
  @Bind(Req(), Param('id'))
  async acceptCompletion(req, id) {
    return this.ordersService.acceptCompletion(id, req.user.userId);
  }

  /**
   * 13. POST /orders/:id/dispute: Khách khiếu nại -> status DISPUTED, tạo ticket cho admin
   */
  @Post(':id/dispute')
  @Roles('CUSTOMER')
  @ApiOperation({
    summary:
      'Khách hàng tạo khiếu nại đơn hàng -> status DISPUTED & tạo Ticket cho Ban Quản trị',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiBody({ type: DisputeOrderDto })
  @ApiResponse({ status: 200, description: 'Gửi khiếu nại thành công' })
  @ApiResponse({
    status: 403,
    description: 'Không có quyền khiếu nại đơn hàng này',
  })
  @Bind(Req(), Param('id'), Body())
  async disputeOrder(req, id, disputeDto) {
    return this.ordersService.disputeOrder(id, req.user.userId, disputeDto);
  }

  /**
   * 14. POST /orders/:id/pay: Xử lý thanh toán, tính commissionPercent, cộng vào WorkerWallet trong 1 transaction
   */
  @Post(':id/pay')
  @Roles('CUSTOMER', 'ADMIN')
  @ApiOperation({
    summary:
      'Khách xác nhận đã trả tiền mặt/chuyển khoản trực tiếp; trừ phí FixGo trong ví thợ và hoàn tất đơn',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiResponse({
    status: 200,
    description: 'Đơn đã quyết toán được xác nhận COMPLETED',
  })
  @ApiResponse({
    status: 400,
    description: 'Đơn hàng chưa có thợ hoặc không hợp lệ',
  })
  @ApiBody({ type: DirectPaymentDto })
  @Bind(Req(), Param('id'), Body())
  async payOrder(req, id, body) {
    const dto = validateInput(DirectPaymentDto, body);
    return this.ordersService.processPayment(id, req.user.userId, dto.method);
  }

  /**
   * 15. POST /orders/:id/review: Khách đánh giá thợ sau khi PAID/COMPLETED
   */
  @Post(':id/review')
  @Roles('CUSTOMER')
  @ApiOperation({
    summary:
      'Khách hàng đánh giá chất lượng thợ (1-5 sao) và cập nhật rating trung bình',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiBody({ type: ReviewOrderDto })
  @ApiResponse({ status: 200, description: 'Đánh giá thành công' })
  @ApiResponse({
    status: 400,
    description: 'Đơn hàng chưa hoàn thành/thanh toán để đánh giá',
  })
  @Bind(Req(), Param('id'), Body())
  async reviewOrder(req, id, reviewDto) {
    return this.ordersService.reviewOrder(id, req.user.userId, reviewDto);
  }

  /**
   * 16. PATCH /orders/:id/adjust-price: Thợ đề xuất phát sinh ngoài báo giá hoặc khách duyệt/từ chối
   */
  @Patch(':id/adjust-price')
  @ApiOperation({
    summary:
      'Xử lý chi phí phát sinh ngoài báo giá (Thợ đề xuất PROPOSE -> Khách duyệt ACCEPT hoặc từ chối REJECT)',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiBody({ type: AdjustPriceDto })
  @ApiResponse({
    status: 200,
    description: 'Xử lý yêu cầu điều chỉnh giá thành công',
  })
  @ApiResponse({ status: 400, description: 'Dữ liệu phát sinh không hợp lệ' })
  @ApiResponse({
    status: 403,
    description: 'Không có quyền thực hiện thao tác này',
  })
  @Bind(Req(), Param('id'), Body())
  async adjustPrice(req, id, adjustPriceDto) {
    return this.ordersService.adjustPrice(
      id,
      req.user.userId,
      req.user.role,
      adjustPriceDto,
    );
  }

  /**
   * 17. PATCH /orders/:id/schedule: Đặt lịch hẹn sau khi không tìm được thợ ngay
   */
  @Patch(':id/schedule')
  @Roles('CUSTOMER')
  @ApiOperation({
    summary:
      'Khách hàng đặt lại lịch hẹn sau khi hệ thống mở rộng bán kính không tìm thấy thợ',
  })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiResponse({ status: 200, description: 'Đặt lịch hẹn thành công' })
  @Bind(Req(), Param('id'), Body('scheduledAt'))
  async scheduleOrder(req, id, scheduledAt) {
    return this.ordersService.scheduleOrder(id, req.user.userId, scheduledAt);
  }

  // ==========================================
  // COMPATIBILITY ALIASES (Tương thích giao diện cũ)
  // ==========================================
  @Patch(':id/arriving')
  @Roles('WORKER')
  @ApiOperation({
    summary: 'Thợ đang di chuyển đến địa điểm (WORKER_EN_ROUTE)',
  })
  @Bind(Req(), Param('id'))
  async markArriving(req, id) {
    return this.ordersService.markArriving(id, req.user.userId);
  }

  @Patch(':id/arrived')
  @Roles('WORKER')
  @ApiOperation({ summary: 'Thợ đã có mặt tại địa điểm (ARRIVED)' })
  @Bind(Req(), Param('id'))
  async markArrived(req, id) {
    return this.ordersService.markArrived(id, req.user.userId);
  }

  @Patch(':id/start')
  @Roles('WORKER')
  @ApiOperation({ summary: 'Thợ bắt đầu thực hiện công việc (IN_PROGRESS)' })
  @Bind(Req(), Param('id'))
  async startWork(req, id) {
    return this.ordersService.startWork(id, req.user.userId);
  }

  @Patch(':id/finish')
  @Roles('WORKER')
  @ApiOperation({
    summary: 'Thợ báo cáo hoàn thành công việc (AWAITING_ACCEPTANCE)',
  })
  @Bind(Req(), Param('id'))
  async finishWork(req, id) {
    return this.ordersService.finishWork(id, req.user.userId);
  }

  @Patch(':id/confirm-completion')
  @Roles('CUSTOMER')
  @ApiOperation({ summary: 'Khách hàng nghiệm thu dịch vụ' })
  @Bind(Req(), Param('id'))
  async confirmCompletion(req, id) {
    return this.ordersService.confirmCompletion(id, req.user.userId);
  }

  @Patch(':id/complete-payment')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Xác nhận thanh toán và hoàn tất đơn (ADMIN)' })
  @Bind(Req(), Param('id'))
  async completePayment(req, id) {
    return this.ordersService.completePayment(id, req.user.userId);
  }
}

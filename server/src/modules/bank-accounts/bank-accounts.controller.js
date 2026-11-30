import { BankDatabaseFilter } from './bank-database.filter';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { BankAccountEvidenceService } from './bank-account-evidence.service';
import { BankEarningsService } from './bank-earnings.service';
import { BankPrivacyInterceptor } from './bank-privacy.interceptor';
import {
  Bind,
  Body,
  Controller,
  Dependencies,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UseFilters,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { BankAccountsService } from './bank-accounts.service';
import {
  BankAccountInputDto,
  SubmitBankAccountDto,
  ReviewBankAccountDto,
  BankDto,
  BankAccountActionDto,
  SubmitBankAccountActionDto,
} from './dto/bank-account.dto';
const uuid = () => new ParseUUIDPipe({ version: '4' });
const ok = (data) => ({ success: true, data });

@ApiTags('worker-bank-account')
@ApiBearerAuth()
@Controller(['workers/me/bank-account', 'workers/me/bank-accounts'])
@UseInterceptors(BankPrivacyInterceptor)
@UseFilters(BankDatabaseFilter)
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('WORKER')
@Dependencies(BankAccountsService, BankAccountEvidenceService)
export class WorkerBankAccountController {
  constructor(service, evidence) {
    this.service = service;
    this.evidence = evidence;
  }
  @Get()
  @ApiOperation({
    summary: 'Tài khoản hiện hành, bản mới nhất và lịch sử đã che số tài khoản',
  })
  @Bind(Req())
  async mine(req) {
    return ok(await this.service.getMine(req.user.userId));
  }
  @Get('events')
  @ApiOperation({
    summary: 'Thông báo ngân hàng của chính tôi từ audit đã commit',
  })
  @Bind(Req(), Query())
  async events(req, query) {
    return ok(await this.service.events(req.user.userId, query));
  }
  @Get('evidence/:id') @Bind(Req(), Param('id', uuid())) async readEvidence(
    req,
    id,
  ) {
    return ok(await this.evidence.read(req.user.userId, id));
  }
  @Post('evidence')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Tải bằng chứng sở hữu riêng tư, tối đa 5MB JPG/PNG/WebP',
  })
  @UseInterceptors(
    FileInterceptor('evidence', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 },
    }),
  )
  @Bind(Req(), UploadedFile())
  async uploadEvidence(req, file) {
    return ok(await this.evidence.upload(req.user.userId, file));
  }
  @Get(':id') @Bind(Req(), Param('id', uuid())) async account(req, id) {
    return ok(await this.service.getAccount(req.user.userId, id));
  }
  @Post('action-otp')
  @ApiBody({ type: BankAccountActionDto })
  @Bind(Req(), Body())
  async actionOtp(req, body) {
    return ok(await this.service.sendActionOtp(req.user.userId, body));
  }
  @Post('actions')
  @ApiBody({ type: SubmitBankAccountActionDto })
  @Bind(Req(), Body())
  async action(req, body) {
    return ok(await this.service.action(req.user.userId, body));
  }

  @Post('otp')
  @ApiOperation({
    summary: 'Gửi OTP thay đổi ngân hàng tới SĐT của tài khoản đăng nhập',
  })
  @ApiBody({ type: BankAccountInputDto })
  @ApiResponse({
    status: 201,
    description: 'OTP đã gửi; không xác minh quyền sở hữu ngân hàng',
  })
  @Bind(Req(), Body())
  async otp(req, body) {
    return ok(await this.service.sendOtp(req.user.userId, body));
  }
  @Post()
  @ApiOperation({
    summary:
      'Lưu thông tin tài khoản tự khai, chưa xác minh; chống gửi trùng theo clientRequestId',
  })
  @ApiBody({ type: SubmitBankAccountDto })
  @Bind(Req(), Body())
  async submit(req, body) {
    return ok(await this.service.submit(req.user.userId, body));
  }
}

@ApiTags('banks')
@ApiBearerAuth()
@Controller('banks')
@UseFilters(BankDatabaseFilter)
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('WORKER', 'ADMIN')
@Dependencies(BankAccountsService)
export class BanksController {
  constructor(service) {
    this.service = service;
  }
  @Get()
  @ApiOperation({ summary: 'Danh mục ngân hàng đang được FixGo hỗ trợ' })
  async list() {
    return ok(await this.service.listBanks());
  }
}

@ApiTags('admin-banking')
@ApiBearerAuth()
@Controller('admin/banking')
@UseInterceptors(BankPrivacyInterceptor)
@UseFilters(BankDatabaseFilter)
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(BankAccountsService, BankAccountEvidenceService)
export class AdminBankAccountsController {
  constructor(service, evidence) {
    this.service = service;
    this.evidence = evidence;
  }
  @Get('evidence/:id') @Bind(Req(), Param('id', uuid())) async evidenceDetail(
    req,
    id,
  ) {
    return ok(await this.evidence.read(req.user.userId, id, true));
  }
  @Get('banks')
  @ApiOperation({ summary: 'Danh mục ngân hàng do quản trị viên quản lý' })
  @Bind(Req())
  async banks(req) {
    return ok(await this.service.catalog(req.user.userId));
  }
  @Post('banks')
  @ApiBody({ type: BankDto })
  @ApiOperation({ summary: 'Thêm ngân hàng và quy tắc độ dài tài khoản' })
  @Bind(Req(), Body())
  async createBank(req, body) {
    return ok(await this.service.saveBank(req.user.userId, null, body));
  }
  @Patch('banks/:id')
  @ApiBody({ type: BankDto })
  @ApiOperation({
    summary: 'Cập nhật hoặc ngừng hỗ trợ ngân hàng, không xóa lịch sử',
  })
  @Bind(Req(), Param('id', uuid()), Body())
  async updateBank(req, id, body) {
    return ok(await this.service.saveBank(req.user.userId, id, body));
  }
  @Get('reviews')
  @ApiOperation({
    summary: 'Danh sách phiên bản tài khoản theo trạng thái, phân trang',
  })
  @Bind(Req(), Query())
  async list(req, query) {
    return ok(await this.service.listReviews(req.user.userId, query));
  }
  @Get('versions/:id')
  @ApiOperation({
    summary: 'Chi tiết phiên bản, tài khoản hiện hành và nhật ký xét duyệt',
  })
  @Bind(Req(), Param('id', uuid()))
  async detail(req, id) {
    return ok(await this.service.detail(req.user.userId, id));
  }
  @Post('versions/:id/reveal')
  @ApiOperation({
    summary: 'Xem số tài khoản để đối soát thủ công, có ghi audit',
  })
  @Bind(Req(), Param('id', uuid()))
  async reveal(req, id) {
    return ok(await this.service.reveal(req.user.userId, id));
  }
  @Post('versions/:id/review')
  @ApiBody({ type: ReviewBankAccountDto })
  @ApiOperation({
    summary: 'Duyệt hoặc yêu cầu bổ sung; chống ghi đè phiên bản cũ',
  })
  @Bind(Req(), Param('id', uuid()), Body())
  async review(req, id, body) {
    return ok(await this.service.review(req.user.userId, id, body));
  }
}

@ApiTags('worker-earnings')
@ApiBearerAuth()
@Controller('workers/me/earnings')
@UseFilters(BankDatabaseFilter)
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('WORKER')
@UseInterceptors(BankPrivacyInterceptor)
@Dependencies(BankEarningsService)
export class WorkerEarningsController {
  constructor(service) {
    this.service = service;
  }
  @Get()
  @ApiOperation({
    summary:
      'Tổng hợp toàn bộ payment PAID của đơn COMPLETED trong khoảng ngày, không phải số dư hay payout',
  })
  @Bind(Req(), Query())
  async summary(req, query) {
    return ok(await this.service.summary(req.user.userId, query));
  }
}

// sizefile-exception: Existing wallet controller; edits add cancel request endpoint for workers.
import { BankPrivacyInterceptor } from '../bank-accounts/bank-privacy.interceptor';
import { BankDatabaseFilter } from '../bank-accounts/bank-database.filter';
import {
  WalletRequestDto,
  ReviewWalletDto,
  WalletAdjustmentDto,
  PlatformBankDto,
  PlatformBankStatusDto,
  WalletPolicyDto,
} from './dto/wallet.dto';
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
  UseInterceptors,
  UseFilters,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { WorkerWalletService } from './worker-wallet.service';
const identity = (req) => req.user.userId || req.user.id;

@UseInterceptors(BankPrivacyInterceptor)
@UseFilters(BankDatabaseFilter)
@ApiTags('worker-wallet')
@ApiBearerAuth()
@Controller('workers/me/wallet')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('WORKER')
@Dependencies(WorkerWalletService)
export class WorkerWalletController {
  constructor(service) {
    this.service = service;
  }
  @Get()
  @ApiOperation({
    summary: 'Số dư ví, điều kiện nhận đơn, lịch sử và ngân hàng nhận tiền',
  })
  @Bind(Req(), Query())
  async summary(req, query) {
    return {
      success: true,
      data: await this.service.summary(identity(req), query),
    };
  }
  @ApiBody({ type: WalletRequestDto })
  @Post('requests')
  @ApiOperation({
    summary: 'Tạo yêu cầu nạp/rút ví; nạp chỉ cộng khi admin đối soát',
  })
  @ApiResponse({
    status: 201,
    description: 'Yêu cầu được lưu hoặc trả lại yêu cầu trùng',
  })
  @Bind(Req(), Body())
  async request(req, body) {
    return {
      success: true,
      data: await this.service.createRequest(identity(req), body),
    };
  }
  @Post('requests/:id/cancel')
  @ApiOperation({
    summary: 'Thợ hủy yêu cầu nạp/rút đang chờ; hoàn lại tiền giữ nếu là rút ví',
  })
  @Bind(Req(), Param('id'))
  async cancelRequest(req, id) {
    return {
      success: true,
      data: await this.service.cancelRequest(identity(req), id),
    };
  }
}

@UseInterceptors(BankPrivacyInterceptor)
@UseFilters(BankDatabaseFilter)
@ApiTags('admin-wallet')
@ApiBearerAuth()
@Controller('admin/wallet')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(WorkerWalletService)
export class AdminWalletController {
  constructor(service) {
    this.service = service;
  }
  @Get()
  @ApiOperation({
    summary: 'Tài khoản thu tiền FixGo và yêu cầu nạp/rút chờ đối soát',
  })
  @Bind(Req(), Query())
  async overview(req, query) {
    return {
      success: true,
      data: await this.service.adminOverview(identity(req), query),
    };
  }
  @Patch('policy')
  @ApiBody({ type: WalletPolicyDto })
  @ApiOperation({
    summary: 'Đặt ngưỡng số dư ví để nhận đơn; không thay đổi các đơn đã nhận',
  })
  @Bind(Req(), Body())
  async policy(req, body) {
    return {
      success: true,
      data: await this.service.updatePolicy(identity(req), body),
    };
  }
  @Get('workers')
  @ApiOperation({ summary: 'Tìm thợ theo tên/số điện thoại để quản lý ví' })
  @Bind(Req(), Query())
  async workers(req, query) {
    return {
      success: true,
      data: await this.service.adminWorkers(identity(req), query),
    };
  }
  @Get('workers/:id')
  @ApiOperation({ summary: 'Số dư và lịch sử ghi sổ ví của một thợ' })
  @Bind(Req(), Param('id'), Query())
  async worker(req, id, query) {
    return {
      success: true,
      data: await this.service.adminWorker(identity(req), id, query),
    };
  }
  @ApiBody({ type: PlatformBankDto })
  @Post('accounts')
  @ApiOperation({ summary: 'Thêm tài khoản ngân hàng nhận tiền nạp của FixGo' })
  @Bind(Req(), Body())
  async add(req, body) {
    return {
      success: true,
      data: await this.service.addAccount(identity(req), body),
    };
  }
  @ApiBody({ type: PlatformBankStatusDto })
  @Patch('accounts/:id')
  @ApiOperation({ summary: 'Bật/tắt tài khoản nhận tiền; giữ nguyên lịch sử' })
  @Bind(Req(), Param('id'), Body())
  async account(req, id, body) {
    return {
      success: true,
      data: await this.service.setAccount(identity(req), id, body),
    };
  }
  @ApiBody({ type: ReviewWalletDto })
  @Post('requests/:id/review')
  @ApiOperation({
    summary: 'Đối soát giao dịch ngân hàng và duyệt/từ chối nạp/rút',
  })
  @Bind(Req(), Param('id'), Body())
  async review(req, id, body) {
    return {
      success: true,
      data: await this.service.review(identity(req), id, body),
    };
  }
  @Post('requests/:id/reveal')
  @ApiOperation({ summary: 'Xem số tài khoản rút tiền đã xác minh; ghi audit' })
  @Bind(Req(), Param('id'))
  async reveal(req, id) {
    return {
      success: true,
      data: await this.service.revealWithdrawal(identity(req), id),
    };
  }
  @ApiBody({ type: WalletAdjustmentDto })
  @Post('adjustments')
  @ApiOperation({
    summary: 'Cộng thưởng hoặc thu phí ví thợ, có lý do và chống ghi trùng',
  })
  @Bind(Req(), Body())
  async adjust(req, body) {
    return {
      success: true,
      data: await this.service.adjust(identity(req), body),
    };
  }
}

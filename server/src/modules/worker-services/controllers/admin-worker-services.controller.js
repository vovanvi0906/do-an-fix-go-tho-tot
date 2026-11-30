import {
  Bind,
  Body,
  Controller,
  Dependencies,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { AdminWorkerServiceQueryService } from '../services/admin-worker-service-query.service';
import { AdminWorkerServiceReviewService } from '../services/admin-worker-service-review.service';

// ADMIN role is re-read from the DB by JwtStrategy; token claims are not trusted.
@ApiTags('admin-worker-services')
@ApiBearerAuth()
@Controller('admin/worker-service-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(AdminWorkerServiceQueryService, AdminWorkerServiceReviewService)
export class AdminWorkerServicesController {
  constructor(query, review) {
    Object.assign(this, { query, review });
  }

  @Get()
  @ApiOperation({
    summary:
      'Yêu cầu đăng ký dịch vụ của đối tác đã duyệt (mặc định PENDING) + thống kê',
  })
  @Bind(Query())
  list(query) {
    return this.query.list(query);
  }

  @Get('workers/:workerId')
  @ApiOperation({
    summary: 'Hồ sơ đối tác, toàn bộ dịch vụ và lịch sử xét duyệt',
  })
  @Bind(Param('workerId'))
  workerDetail(workerId) {
    return this.query.workerDetail(workerId);
  }

  @Post('bulk-approve')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Duyệt nhiều yêu cầu (từng yêu cầu được kiểm tra độc lập)',
  })
  @Bind(Req(), Body())
  bulkApprove(req, body) {
    return this.review.bulkApprove(req.user, body);
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Duyệt một dịch vụ (PENDING → APPROVED)' })
  @Bind(Req(), Param('id'), Body())
  approve(req, id, body) {
    return this.review.approve(req.user, id, body);
  }

  @Patch(':id/reject')
  @ApiOperation({
    summary: 'Từ chối một dịch vụ kèm lý do (PENDING → REJECTED)',
  })
  @Bind(Req(), Param('id'), Body())
  reject(req, id, body) {
    return this.review.reject(req.user, id, body);
  }
}

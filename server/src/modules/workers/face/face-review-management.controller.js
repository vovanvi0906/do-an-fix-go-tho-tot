import {
  Bind,
  Controller,
  Dependencies,
  Get,
  Param,
  Query,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { FaceReviewManagementService } from './face-review-management.service';
import { FaceManagementQueryDto } from '../dto/face-management.dto';
@ApiTags('admin-worker-face')
@ApiBearerAuth()
@Controller('admin/face-reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(FaceReviewManagementService)
export class FaceReviewManagementController {
  constructor(service) {
    this.service = service;
  }
  @Get()
  @ApiOperation({
    summary:
      'Quản lý toàn bộ trạng thái FaceID, thống kê và phân trang; chỉ metadata',
  })
  @ApiResponse({ status: 200 })
  @Bind(Req(), Query())
  async list(req, query) {
    const dto = plainToInstance(FaceManagementQueryDto, query);
    if (
      validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length
    )
      throw new BadRequestException('Bộ lọc hồ sơ không hợp lệ');
    return {
      success: true,
      data: await this.service.list(req.user.userId, dto),
    };
  }
  @Get(':workerId')
  @ApiOperation({
    summary:
      'Kết quả duyệt và lịch sử hồ sơ FaceID của thợ; không trả ảnh hoặc vector',
  })
  @ApiResponse({ status: 200 })
  @Bind(Req(), Param('workerId'))
  async detail(req, workerId) {
    return {
      success: true,
      data: await this.service.detail(req.user.userId, workerId),
    };
  }
}

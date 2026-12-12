import {
  Bind,
  Controller,
  Dependencies,
  Get,
  Patch,
  Param,
  Query,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { WorkerNotificationsService } from './worker-notifications.service';
import { WorkerNotificationQueryDto } from './worker-notifications.dto';
@ApiTags('worker-notifications')
@ApiBearerAuth()
@Controller('workers/me/notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('WORKER')
@Dependencies(WorkerNotificationsService)
export class WorkerNotificationsController {
  constructor(service) {
    this.service = service;
  }
  @Get()
  @ApiOperation({
    summary: 'Hộp thư thông báo của chính thợ, có bộ lọc và phân trang',
  })
  @ApiResponse({ status: 200 })
  @Bind(Req(), Query())
  async list(req, query) {
    const dto = plainToInstance(WorkerNotificationQueryDto, query);
    if (
      validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length
    )
      throw new BadRequestException('Bộ lọc thông báo không hợp lệ');
    return {
      success: true,
      data: await this.service.list(req.user.userId, dto),
    };
  }
  @Get('unread-count')
  @ApiOperation({ summary: 'Số thông báo chưa đọc của chính thợ' })
  @ApiResponse({ status: 200 })
  @Bind(Req())
  async unread(req) {
    return { success: true, data: await this.service.unread(req.user.userId) };
  }
  @Patch('read-all')
  @ApiOperation({
    summary: 'Đánh dấu thông báo hiện có của chính thợ là đã đọc',
  })
  @ApiResponse({ status: 200 })
  @Bind(Req())
  async readAll(req) {
    return { success: true, data: await this.service.readAll(req.user.userId) };
  }
  @Patch(':id/read')
  @ApiOperation({ summary: 'Đọc một thông báo thuộc hộp thư của chính thợ' })
  @ApiResponse({ status: 200 })
  @Bind(Req(), Param('id'))
  async read(req, id) {
    return {
      success: true,
      data: await this.service.read(req.user.userId, id),
    };
  }
}

import { Bind, Body, Controller, Dependencies, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { validateInput } from '../support/domain/validate-input';
import { SeenAdminNotificationsDto } from './admin-notifications.dto';
import { AdminNotificationsService } from './admin-notifications.service';
@ApiTags('admin-notifications') @ApiBearerAuth()
@Controller('admin/notifications') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADMIN')
@Dependencies(AdminNotificationsService)
export class AdminNotificationsController {
  constructor(service) { this.service = service; }
  @Get() @ApiOperation({ summary: 'Thông báo và số thay đổi chưa xem theo từng chức năng của admin hiện tại' }) @Bind(Req(), Query())
  async list(req, query) { return { success: true, data: await this.service.list(req.user.userId || req.user.id, query) }; }
  @Patch(':id/read') @ApiOperation({ summary: 'Đánh dấu một thông báo đã đọc cho admin hiện tại' }) @Bind(Req(), Param('id', new ParseUUIDPipe()), Body())
  async markOne(req, id) { await this.service.markOne(req.user.userId || req.user.id, id); return { success: true }; }
  @Post('seen') @ApiOperation({ summary: 'Đánh dấu đã xem một chức năng hoặc tất cả thông báo đến mốc đã tải' }) @ApiBody({ type: SeenAdminNotificationsDto }) @Bind(Req(), Body())
  async seen(req, body) { return { success: true, data: await this.service.markSeen(req.user.userId || req.user.id, validateInput(SeenAdminNotificationsDto, body)) }; }
}

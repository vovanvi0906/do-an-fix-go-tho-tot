import {
  Bind, Body, Controller, Dependencies, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { FeedbackService } from './feedback.service';

@ApiTags('admin-feedback')
@ApiBearerAuth()
@Controller('admin/feedback')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(FeedbackService)
export class AdminFeedbackController {
  constructor(feedbackService) {
    this.feedbackService = feedbackService;
  }

  @Get()
  @ApiOperation({ summary: 'Danh sách góp ý từ khách hàng kèm thống kê' })
  @Bind(Query())
  list(query) {
    return this.feedbackService.adminList(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết góp ý (tự động đánh dấu đã đọc)' })
  @Bind(Param('id', new ParseUUIDPipe()))
  detail(id) {
    return this.feedbackService.adminDetail(id);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Đánh dấu góp ý đã đọc' })
  @Bind(Param('id', new ParseUUIDPipe()))
  markRead(id) {
    return this.feedbackService.adminMarkRead(id);
  }

  @Post(':id/reply')
  @ApiOperation({ summary: 'Admin phản hồi góp ý tới khách hàng' })
  @Bind(Req(), Param('id', new ParseUUIDPipe()), Body())
  reply(req, id, body) {
    return this.feedbackService.adminReply(req.user, id, body);
  }
}

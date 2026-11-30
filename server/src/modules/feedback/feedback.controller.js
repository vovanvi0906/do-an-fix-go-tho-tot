import { Bind, Body, Controller, Dependencies, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { FeedbackService } from './feedback.service';

@ApiTags('feedback')
@ApiBearerAuth()
@Controller('feedback')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CUSTOMER', 'WORKER')
@Dependencies(FeedbackService)
export class FeedbackController {
  constructor(feedbackService) {
    this.feedbackService = feedbackService;
  }

  @Post()
  @ApiOperation({ summary: 'Khách hàng gửi góp ý mới tới quản trị viên' })
  @Bind(Req(), Body())
  create(req, body) {
    return this.feedbackService.create(req.user, body);
  }

  @Get('my')
  @ApiOperation({ summary: 'Danh sách góp ý đã gửi của tôi kèm phản hồi từ Admin' })
  @Bind(Req())
  listMine(req) {
    return this.feedbackService.listMine(req.user);
  }
}

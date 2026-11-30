import {
  Bind,
  Body,
  Controller,
  Dependencies,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { SupportUploadInterceptor } from './support-upload.config';
import { SupportTicketCreateService } from '../services/support-ticket-create.service';
import { SupportTicketsService } from '../services/support-tickets.service';
import { SupportMessagesService } from '../services/support-messages.service';
import { SupportTicketCloseService } from '../services/support-ticket-close.service';
import { supportIdPipe } from './support-id.pipe';

// Requester side (Worker today, Customer-ready). Identity always comes from the JWT session.
@ApiTags('support')
@ApiBearerAuth()
@Controller('support/tickets')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('WORKER', 'CUSTOMER')
@Dependencies(
  SupportTicketCreateService,
  SupportTicketsService,
  SupportMessagesService,
  SupportTicketCloseService,
)
export class SupportTicketsController {
  constructor(creator, tickets, messages, closer) {
    Object.assign(this, { creator, tickets, messages, closer });
  }

  @Post()
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiOperation({
    summary:
      'Gửi yêu cầu hỗ trợ (tối đa 3 ảnh JPG/PNG/WebP ≤ 5MB, chống gửi trùng bằng clientRequestId)',
  })
  @UseInterceptors(SupportUploadInterceptor)
  @Bind(Req(), Body(), UploadedFiles())
  create(req, body, files) {
    return this.creator.create(req.user, body, files || []);
  }

  @Get()
  @ApiOperation({
    summary: 'Danh sách yêu cầu hỗ trợ của tôi (lọc trạng thái, phân trang)',
  })
  @Bind(Req(), Query())
  list(req, query) {
    return this.tickets.list(req.user, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết yêu cầu hỗ trợ của tôi kèm phản hồi' })
  @Bind(Req(), Param('id', supportIdPipe()))
  detail(req, id) {
    return this.tickets.detail(req.user, id);
  }

  @Get(':id/messages')
  @ApiOperation({
    summary: 'Phản hồi của yêu cầu (after=ISO để chỉ lấy phản hồi mới)',
  })
  @Bind(Req(), Param('id', supportIdPipe()), Query())
  listMessages(req, id, query) {
    return this.tickets.messages(req.user, id, query);
  }

  @Post(':id/messages')
  @ApiOperation({
    summary: 'Gửi nội dung bổ sung (không áp dụng cho yêu cầu đã đóng)',
  })
  @Bind(Req(), Param('id', supportIdPipe()), Body())
  addMessage(req, id, body) {
    return this.messages.add(req.user, id, body);
  }

  @Post(':id/read')
  @HttpCode(200)
  @ApiOperation({ summary: 'Đánh dấu đã xem cập nhật mới nhất' })
  @Bind(Req(), Param('id', supportIdPipe()))
  markRead(req, id) {
    return this.tickets.markRead(req.user, id);
  }

  @Post(':id/close')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Người gửi xác nhận đóng yêu cầu đã được giải quyết',
  })
  @Bind(Req(), Param('id', supportIdPipe()))
  close(req, id) {
    return this.closer.close(req.user, id);
  }
}

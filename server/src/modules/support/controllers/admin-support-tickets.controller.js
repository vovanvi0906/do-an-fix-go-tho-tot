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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { AdminSupportService } from '../services/admin-support.service';
import { AdminSupportWorkflowService } from '../services/admin-support-workflow.service';
import { SupportMessagesService } from '../services/support-messages.service';
import { supportIdPipe } from './support-id.pipe';

// Backend-enforced: ADMIN role is re-read from DB by JwtStrategy, never trusted from the token.
@ApiTags('admin-support')
@ApiBearerAuth()
@Controller('admin/support')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(
  AdminSupportService,
  AdminSupportWorkflowService,
  SupportMessagesService,
)
export class AdminSupportTicketsController {
  constructor(admin, workflow, messages) {
    Object.assign(this, { admin, workflow, messages });
  }

  @Get('tickets')
  @ApiOperation({
    summary:
      'Danh sách yêu cầu hỗ trợ + thống kê theo trạng thái (toàn bộ dữ liệu đã lọc)',
  })
  @Bind(Req(), Query())
  list(req, query) {
    return this.admin.list(req.user, query);
  }

  @Get('assignees')
  @ApiOperation({ summary: 'Danh sách quản trị viên có thể phân công' })
  assignees() {
    return this.admin.assignees();
  }

  @Get('tickets/:id')
  @ApiOperation({ summary: 'Chi tiết yêu cầu hỗ trợ (kèm lịch sử cập nhật)' })
  @Bind(Param('id', supportIdPipe()))
  detail(id) {
    return this.admin.detail(id);
  }

  @Get('tickets/:id/messages')
  @Bind(Req(), Param('id', supportIdPipe()), Query())
  listMessages(req, id, query) {
    return this.admin.messages(req.user, id, query);
  }

  @Post('tickets/:id/messages')
  @ApiOperation({ summary: 'Admin phản hồi người gửi' })
  @Bind(Req(), Param('id', supportIdPipe()), Body())
  reply(req, id, body) {
    return this.messages.add(req.user, id, body, { staff: true });
  }

  @Patch('tickets/:id/status')
  @ApiOperation({
    summary: 'Cập nhật trạng thái theo FSM (OPEN→IN_PROGRESS→RESOLVED→CLOSED)',
  })
  @Bind(Req(), Param('id', supportIdPipe()), Body())
  updateStatus(req, id, body) {
    return this.workflow.updateStatus(req.user, id, body);
  }

  @Patch('tickets/:id/assign')
  @ApiOperation({ summary: 'Phân công quản trị viên phụ trách' })
  @Bind(Req(), Param('id', supportIdPipe()), Body())
  assign(req, id, body) {
    return this.workflow.assign(req.user, id, body);
  }
}

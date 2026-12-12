import { Bind, Body, Controller, Dependencies, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminDisputesService } from './admin-disputes.service';
import { AdminDisputesWorkflowService } from './admin-disputes-workflow.service';

@ApiTags('admin-disputes')
@ApiBearerAuth()
@Controller('admin/disputes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(AdminDisputesService, AdminDisputesWorkflowService)
export class AdminDisputesController {
  constructor(disputes, workflow) {
    this.disputes = disputes;
    this.workflow = workflow;
  }

  @Get('summary')
  @ApiOperation({ summary: 'Thống kê hồ sơ khiếu nại & tranh chấp' })
  summary() {
    return this.disputes.summary();
  }

  @Get()
  @ApiOperation({ summary: 'Danh sách tranh chấp (phân trang server-side)' })
  @Bind(Query())
  list(query) {
    return this.disputes.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết tranh chấp kèm đơn hàng, thanh toán, hội thoại' })
  @Bind(Param('id', new ParseUUIDPipe()))
  detail(id) {
    return this.disputes.detail(id);
  }

  @Post('from-order/:orderId')
  @ApiOperation({ summary: 'Tạo hồ sơ tranh chấp từ đơn DISPUTED chưa có ticket' })
  @Bind(Req(), Param('orderId', new ParseUUIDPipe()))
  createFromOrder(req, orderId) {
    return this.disputes.createFromOrder(req.user, orderId);
  }

  @Patch(':id/workflow')
  @ApiOperation({ summary: 'Cập nhật trạng thái, phân công, phân loại & ghi chú nội bộ tranh chấp' })
  @Bind(Req(), Param('id', new ParseUUIDPipe()), Body())
  updateWorkflow(req, id, body) {
    return this.workflow.updateWorkflow(req.user, id, body);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Admin gửi phản hồi trong hồ sơ tranh chấp' })
  @Bind(Req(), Param('id', new ParseUUIDPipe()), Body())
  addMessage(req, id, body) {
    return this.workflow.addMessage(req.user, id, body);
  }
}

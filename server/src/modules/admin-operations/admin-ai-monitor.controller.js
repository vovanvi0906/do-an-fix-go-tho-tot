import { Bind, Controller, Dependencies, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminAiMonitorService } from './admin-ai-monitor.service';

@ApiTags('admin-ai-overview')
@ApiBearerAuth()
@Controller('admin/ai')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(AdminAiMonitorService)
export class AdminAiMonitorController {
  constructor(aiMonitor) {
    this.aiMonitor = aiMonitor;
  }

  @Get('overview')
  @ApiOperation({ summary: 'Tổng quan trạng thái AI Service, Model Registry, Phạm vi Catalog và lịch sử phân tích (read-only)' })
  @Bind(Query())
  overview(query) {
    return this.aiMonitor.overview(query);
  }
}

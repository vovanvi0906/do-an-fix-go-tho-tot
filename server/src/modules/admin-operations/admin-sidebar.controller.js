import { Controller, Dependencies, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminSidebarService } from './admin-sidebar.service';

@ApiTags('admin-sidebar')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(AdminSidebarService)
export class AdminSidebarController {
  constructor(sidebarService) {
    this.sidebarService = sidebarService;
  }

  @Get('sidebar-badges')
  @ApiOperation({ summary: 'Đếm thực tế số lượng mục chờ xử lý cho sidebar Admin' })
  getBadges() {
    return this.sidebarService.getBadges();
  }
}

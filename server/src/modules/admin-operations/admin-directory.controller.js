import { Bind, Body, Controller, Dependencies, Get, Param, ParseUUIDPipe, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminDirectoryService } from './admin-directory.service';

@ApiTags('admin-directory')
@ApiBearerAuth()
@Controller('admin/directory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(AdminDirectoryService)
export class AdminDirectoryController {
  constructor(directory) {
    this.directory = directory;
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Chi tiết người dùng kèm lịch sử đơn hàng, thanh toán và hỗ trợ' })
  @Bind(Param('id', new ParseUUIDPipe()))
  userDetail(id) {
    return this.directory.getUserDetail(id);
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Khóa hoặc mở khóa tài khoản người dùng an toàn' })
  @Bind(Req(), Param('id', new ParseUUIDPipe()), Body())
  setUserStatus(req, id, body) {
    return this.directory.setUserStatus(req.user, id, body?.status);
  }

  @Get('workers/:id')
  @ApiOperation({ summary: 'Hồ sơ đối tác thợ đầy đủ (thu nhập, hoa hồng, ví ký quỹ, ngân hàng che)' })
  @Bind(Param('id', new ParseUUIDPipe()))
  workerDetail(id) {
    return this.directory.getWorkerDetail(id);
  }
}

import { Bind, Body, Controller, Dependencies, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { validateInput } from '../support/domain/validate-input';
import { VoucherDto, VoucherPreviewDto, VoucherActivationDto } from './dto/voucher.dto';
import { VouchersService } from './vouchers.service';

@ApiTags('admin-vouchers') @ApiBearerAuth()
@Controller('admin/vouchers') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('ADMIN')
@Dependencies(VouchersService)
export class AdminVouchersController {
  constructor(service) { this.service = service; }
  @Get() @ApiOperation({ summary: 'Danh sách và tìm kiếm voucher' }) @Bind(Query())
  async list(query) { return { success: true, data: await this.service.list(query) }; }
  @Post() @ApiOperation({ summary: 'Tạo voucher do FixGo tài trợ' }) @ApiBody({ type: VoucherDto }) @Bind(Body())
  async create(body) { return { success: true, data: await this.service.save(null, validateInput(VoucherDto, body)) }; }
  @Patch(':id') @ApiOperation({ summary: 'Cập nhật điều kiện voucher' }) @ApiBody({ type: VoucherDto }) @Bind(Param('id'), Body())
  async update(id, body) { return { success: true, data: await this.service.save(id, validateInput(VoucherDto, body)) }; }
  @Patch(':id/active') @ApiOperation({ summary: 'Bật hoặc tắt voucher' }) @ApiBody({ type: VoucherActivationDto }) @Bind(Param('id'), Body())
  async activate(id, body) { return { success: true, data: await this.service.activate(id, validateInput(VoucherActivationDto, body).isActive) }; }
}
@ApiTags('customer-vouchers') @ApiBearerAuth()
@Controller('vouchers') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('CUSTOMER')
@Dependencies(VouchersService)
export class VouchersController {
  constructor(service) { this.service = service; }
  @Get() @ApiOperation({ summary: 'Voucher đang còn lượt dùng cho khách hiện tại' }) @Bind(Req())
  async available(req) { return { success: true, data: await this.service.available(req.user.userId || req.user.id) }; }
  @Post('preview') @ApiOperation({ summary: 'Kiểm tra voucher trên giá dịch vụ từ máy chủ' }) @ApiBody({ type: VoucherPreviewDto }) @Bind(Req(), Body())
  async preview(req, body) { return { success: true, data: await this.service.preview(req.user.userId || req.user.id, validateInput(VoucherPreviewDto, body)) }; }
}

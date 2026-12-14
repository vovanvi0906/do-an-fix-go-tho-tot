import {
  Controller,
  Post,
  Body,
  Req,
  Bind,
  Dependencies,
  UseGuards,
  HttpCode,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody, ApiResponse } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { MapsService } from './maps.service';
import { AddressSearchDto, AddressPlaceDto, AddressReverseDto } from './maps.dto';

export function validateAddressDto(Dto, body) {
  const value = plainToInstance(Dto, body || {});
  if (
    !body ||
    Array.isArray(body) ||
    typeof body !== 'object' ||
    validateSync(value, { whitelist: true, forbidNonWhitelisted: true }).length
  )
    throw new BadRequestException(
      'Thông tin tra địa chỉ không hợp lệ. Kiểm tra địa chỉ và tọa độ.',
    );
  return value;
}
@ApiTags('maps')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CUSTOMER', 'WORKER', 'ADMIN')
@Controller('maps')
@Dependencies(MapsService)
export class MapsController {
  constructor(maps) {
    this.maps = maps;
  }
  @Post('search')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Tìm địa chỉ Việt Nam, ưu tiên quanh ghim của khách; không tự chọn kết quả đầu',
  })
  @ApiBody({ type: AddressSearchDto })
  @ApiResponse({ status: 200, description: 'Tối đa 5 địa chỉ để khách chọn' })
  @Bind(Req(), Body())
  async search(req, body) {
    const dto = validateAddressDto(AddressSearchDto, body);
    this.maps.rateLimit(req.user.userId, 'search');
    return { success: true, data: await this.maps.search(dto) };
  }
  @Post('place')
  @HttpCode(200)
  @ApiOperation({ summary: 'Lấy tọa độ của địa chỉ khách đã chọn' })
  @ApiBody({ type: AddressPlaceDto })
  @ApiResponse({ status: 200, description: 'Địa chỉ và tọa độ từ VIETMAP' })
  @Bind(Req(), Body())
  async place(req, body) {
    const dto = validateAddressDto(AddressPlaceDto, body);
    this.maps.rateLimit(req.user.userId, 'place');
    return { success: true, data: await this.maps.place(dto) };
  }
  @Post('reverse')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Tra địa chỉ gợi ý từ ghim; không xác nhận số nhà và không đổi địa chỉ đã nhập',
  })
  @ApiBody({ type: AddressReverseDto })
  @ApiResponse({ status: 200, description: 'Các địa chỉ gần ghim, kèm nguồn dữ liệu' })
  @Bind(Req(), Body())
  async reverse(req, body) {
    const dto = validateAddressDto(AddressReverseDto, body);
    this.maps.rateLimit(req.user.userId, 'reverse');
    return { success: true, data: await this.maps.reverse(dto) };
  }
}

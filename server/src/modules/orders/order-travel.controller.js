import {
  Controller,
  Get,
  Post,
  HttpCode,
  Req,
  Param,
  Body,
  Bind,
  Dependencies,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { OrderTravelService } from './order-travel.service';
import { OrderGateway } from './orders.gateway';
import { TravelLocationDto } from './dto/travel-location.dto';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
@Dependencies(OrderTravelService, OrderGateway)
export class OrderTravelController {
  constructor(travel, gateway) {
    this.travel = travel;
    this.gateway = gateway;
  }
  @Get(':id/travel')
  @Roles('CUSTOMER', 'WORKER', 'ADMIN')
  @ApiOperation({
    summary: 'Vị trí mới nhất và lịch sử di chuyển thuộc đơn được phép xem',
  })
  @ApiResponse({
    status: 200,
    description: 'Snapshot hành trình, có thời gian GPS và thời gian máy chủ',
  })
  @Bind(Req(), Param('id'))
  async snapshot(req, id) {
    return {
      success: true,
      data: await this.travel.snapshot(req.user.userId, id),
    };
  }
  @Post(':id/travel/location')
  @HttpCode(200)
  @Roles('WORKER')
  @ApiOperation({
    summary: 'Gửi GPS hành trình qua HTTP, hỗ trợ tác vụ nền và kết nối lại',
  })
  @ApiBody({ type: TravelLocationDto })
  @ApiResponse({
    status: 200,
    description: 'Đã ghi nhận hoặc bỏ qua vị trí cũ/trùng',
  })
  @Bind(Req(), Param('id'), Body())
  async record(req, id, body) {
    const result = await this.travel.record(req.user.userId, id, body);
    if (result.accepted)
      this.gateway.emitWorkerLocationUpdate(
        id,
        result.point.lat,
        result.point.lng,
        result.point,
      );
    return { success: true, data: result };
  }
}

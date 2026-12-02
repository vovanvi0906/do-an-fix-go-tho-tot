import {
  Bind,
  Body,
  Controller,
  Dependencies,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { WorkerServiceRegistryService } from '../services/worker-service-registry.service';
import { WorkerServiceRequestService } from '../services/worker-service-request.service';
import { WorkerServiceAvailabilityService } from '../services/worker-service-availability.service';
import { WorkerServiceEventsService } from '../services/worker-service-events.service';

// The legacy PUT /workers/me/services (initial application, replace semantics) stays in WorkersController.
@ApiTags('worker-services')
@ApiBearerAuth()
@Controller('workers/me')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('WORKER')
@Dependencies(
  WorkerServiceRegistryService,
  WorkerServiceRequestService,
  WorkerServiceAvailabilityService,
  WorkerServiceEventsService,
)
export class WorkerServicesController {
  constructor(registry, requests, availability, events) {
    Object.assign(this, { registry, requests, availability, events });
  }

  @Get('services')
  @Header('Cache-Control', 'no-cache, no-store, must-revalidate')
  @ApiOperation({
    summary: 'Dịch vụ đã đăng ký của tôi kèm trạng thái và thống kê',
  })
  @Bind(Req())
  listMine(req) {
    return this.registry.listMine(req.user.id);
  }

  @Get('service-catalog')
  @Header('Cache-Control', 'no-cache, no-store, must-revalidate')
  @ApiOperation({
    summary:
      'Danh mục → Đối tượng → Dịch vụ đang cung cấp, kèm trạng thái đăng ký của tôi',
  })
  @Bind(Req())
  catalog(req) {
    return this.registry.catalog(req.user.id);
  }

  @Get('service-events')
  @ApiOperation({
    summary: 'Lịch sử kết quả xét duyệt dịch vụ của tôi (cho tab Thông báo)',
  })
  @Bind(Req(), Query('page'))
  listEvents(req, page) {
    return this.events.list(req.user.id, page);
  }

  @Post('service-requests')
  @ApiOperation({
    summary:
      'Đăng ký thêm dịch vụ (bổ sung, chờ Admin duyệt; hồ sơ phải APPROVED)',
  })
  @Bind(Req(), Body())
  request(req, body) {
    return this.requests.request(req.user, body);
  }

  @Patch('services/:id/availability')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Ngừng hoặc kích hoạt lại nhận việc cho một dịch vụ đã được duyệt',
  })
  @Bind(Req(), Param('id'), Body())
  setAvailability(req, id, body) {
    return this.availability.set(req.user, id, body);
  }
}

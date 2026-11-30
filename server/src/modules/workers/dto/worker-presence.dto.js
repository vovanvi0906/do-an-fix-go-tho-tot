import { IsNumber, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class WorkerPresenceDto {
  @ApiProperty({ type: Number, description: 'Vĩ độ vị trí thợ đang bật nhận đơn', minimum: -90, maximum: 90 })
  @IsNumber({}, { message: 'Vĩ độ phải là số hợp lệ' })
  @Min(-90, { message: 'Vĩ độ không hợp lệ' })
  @Max(90, { message: 'Vĩ độ không hợp lệ' })
  lat;

  @ApiProperty({ type: Number, description: 'Kinh độ vị trí thợ đang bật nhận đơn', minimum: -180, maximum: 180 })
  @IsNumber({}, { message: 'Kinh độ phải là số hợp lệ' })
  @Min(-180, { message: 'Kinh độ không hợp lệ' })
  @Max(180, { message: 'Kinh độ không hợp lệ' })
  lng;
}

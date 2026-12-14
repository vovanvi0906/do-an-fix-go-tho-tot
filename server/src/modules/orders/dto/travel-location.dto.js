import { IsNumber, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class TravelLocationDto {
  @ApiProperty({ type: Number, description: 'Vĩ độ GPS thực tế của thợ' })
  @IsNumber({}, { message: 'Vĩ độ phải là số' })
  @Min(-90)
  @Max(90)
  lat;
  @ApiProperty({ type: Number, description: 'Kinh độ GPS thực tế của thợ' })
  @IsNumber({}, { message: 'Kinh độ phải là số' })
  @Min(-180)
  @Max(180)
  lng;
  @ApiProperty({
    type: Number,
    description: 'Độ chính xác GPS, tối đa 100 mét',
  })
  @IsNumber({}, { message: 'Độ chính xác GPS phải là số' })
  @Min(0)
  @Max(100)
  accuracy;
  @ApiProperty({
    type: Number,
    description: 'Thời gian thiết bị ghi nhận GPS (Unix milliseconds)',
  })
  @IsNumber({}, { message: 'Thời gian ghi nhận GPS phải là số' })
  capturedAt;
}

import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { FACE_MANAGEMENT_STATUSES } from '../face/face-review-management.service';
export class FaceManagementQueryDto {
  @ApiPropertyOptional({ enum: ['ALL', ...FACE_MANAGEMENT_STATUSES] })
  @IsOptional()
  @IsIn(['ALL', ...FACE_MANAGEMENT_STATUSES], {
    message: 'Trạng thái hồ sơ không hợp lệ',
  })
  status = 'ALL';
  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search = '';
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  page = 1;
  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;
}

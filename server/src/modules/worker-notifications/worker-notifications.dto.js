import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
export class WorkerNotificationQueryDto {
  @ApiPropertyOptional({ enum: ['ALL', 'JOB', 'ACCOUNT', 'EARNING'] })
  @IsOptional()
  @IsIn(['ALL', 'JOB', 'ACCOUNT', 'EARNING'])
  category = 'ALL';
  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsOptional()
  @IsIn(['true', 'false'])
  unreadOnly = 'false';
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  page = 1;
  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}

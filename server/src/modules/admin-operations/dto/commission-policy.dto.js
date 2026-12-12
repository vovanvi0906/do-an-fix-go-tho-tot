import { IsDateString, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class CommissionPolicyDto {
  @ApiProperty({ type: Number, minimum: 0, maximum: 100, description: 'Tỷ lệ phí FixGo trên đơn mới, theo phần trăm' })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Hoa hồng phải là số, tối đa 2 chữ số thập phân.' })
  @Min(0, { message: 'Hoa hồng tối thiểu là 0%.' })
  @Max(100, { message: 'Hoa hồng tối đa là 100%.' })
  defaultCommissionRate;

  @ApiPropertyOptional({ type: String, description: 'Thời điểm cập nhật hiện tại để tránh ghi đè cấu hình đã đổi' })
  @IsOptional()
  @IsDateString()
  expectedUpdatedAt;
}

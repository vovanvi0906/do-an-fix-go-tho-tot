import { IsBoolean, IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Matches, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class VoucherDto {
  @ApiProperty({ type: String, description: 'Mã ưu đãi, không đổi sau khi tạo' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString() @Length(3, 40) @Matches(/^[A-Z0-9_-]+$/, { message: 'Mã chỉ gồm chữ, số, gạch ngang và gạch dưới.' })
  code;
  @ApiProperty({ type: String }) @Transform(({ value }) => typeof value === 'string' ? value.trim() : value) @IsString() @Length(3, 120)
  title;
  @ApiPropertyOptional({ type: String }) @IsOptional() @IsString() @Length(0, 500)
  description;
  @ApiProperty({ type: String, enum: ['PERCENTAGE', 'FIXED'] }) @IsIn(['PERCENTAGE', 'FIXED'])
  discountType;
  @ApiProperty({ type: Number, description: 'Phần trăm hoặc số tiền VND' }) @IsNumber({ maxDecimalPlaces: 2 }) @Min(1) @Max(9999999999)
  discountValue;
  @ApiPropertyOptional({ type: Number }) @IsOptional() @IsInt() @Min(0) @Max(9999999999)
  minOrderValue;
  @ApiPropertyOptional({ type: Number }) @IsOptional() @IsInt() @Min(1) @Max(9999999999)
  maxDiscount;
  @ApiProperty({ type: String }) @IsDateString()
  startDate;
  @ApiProperty({ type: String }) @IsDateString()
  endDate;
  @ApiPropertyOptional({ type: Number }) @IsOptional() @IsInt() @Min(1) @Max(100000000)
  usageLimit;
  @ApiProperty({ type: Number }) @IsInt() @Min(1) @Max(1000000)
  perUserLimit;
  @ApiPropertyOptional({ type: String }) @IsOptional() @IsString() @Length(1, 100)
  categoryId;
  @ApiProperty({ type: Boolean }) @IsBoolean()
  firstOrderOnly;
  @ApiProperty({ type: Boolean }) @IsBoolean()
  isActive;
}
export class VoucherActivationDto {
  @ApiProperty({ type: Boolean }) @IsBoolean()
  isActive;
}
export class VoucherPreviewDto {
  @ApiProperty({ type: String }) @IsString() @Length(3, 40)
  code;
  @ApiProperty({ type: String, description: 'Dịch vụ lấy giá từ catalog máy chủ' }) @IsString() @Length(1, 100)
  serviceId;
}

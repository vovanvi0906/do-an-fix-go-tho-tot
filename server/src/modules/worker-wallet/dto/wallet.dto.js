import { Transform } from 'class-transformer';
const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WalletRequestDto {
  @ApiProperty({ type: String, enum: ['DEPOSIT', 'WITHDRAW'] })
  @IsIn(['DEPOSIT', 'WITHDRAW'])
  kind;
  @ApiProperty({ type: Number, minimum: 10000, maximum: 100000000 })
  @IsInt()
  @Min(10000)
  @Max(100000000)
  amount;
  @ApiProperty({ type: String }) @IsUUID() clientRequestId;
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  platformBankAccountId;
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  bankAccountVersionId;
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  @Transform(trim)
  note;
}
export class ReviewWalletDto {
  @ApiProperty({ type: String, enum: ['APPROVED', 'REJECTED'] })
  @IsIn(['APPROVED', 'REJECTED'])
  status;
  @ApiProperty({ type: String })
  @IsString()
  @Length(5, 500)
  @Transform(trim)
  note;
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @Length(5, 120)
  @Transform(trim)
  bankTransferRef;
}
export class WalletAdjustmentDto {
  @ApiProperty({ type: String }) @IsUUID() workerId;
  @ApiProperty({ type: String, enum: ['BONUS', 'FEE'] })
  @IsIn(['BONUS', 'FEE'])
  kind;
  @ApiProperty({ type: Number }) @IsInt() @Min(1) @Max(100000000) amount;
  @ApiProperty({ type: String }) @IsUUID() clientRequestId;
  @ApiProperty({ type: String })
  @IsString()
  @Length(5, 500)
  @Transform(trim)
  note;
}
export class PlatformBankDto {
  @ApiProperty({ type: String })
  @IsString()
  @Length(2, 120)
  @Transform(trim)
  bankName;
  @ApiProperty({ type: String })
  @IsString()
  @Matches(/^[A-Za-z0-9-]{2,20}$/)
  @Transform(trim)
  bankCode;
  @ApiProperty({ type: String })
  @IsString()
  @Matches(/^\d{5,30}$/)
  @Transform(trim)
  accountNumber;
  @ApiProperty({ type: String })
  @IsString()
  @Length(2, 100)
  @Transform(trim)
  holderName;
}
export class PlatformBankStatusDto {
  @ApiProperty({ type: Boolean }) @IsBoolean() isActive;
}
export class DirectPaymentDto {
  @ApiProperty({ type: String, enum: ['CASH', 'BANK_TRANSFER'] })
  @IsIn(['CASH', 'BANK_TRANSFER'])
  method;
}

export class WalletPolicyDto {
  @ApiProperty({
    type: Number,
    minimum: 0,
    maximum: 100000000,
    description: 'Ngưỡng số dư VND; số dư phải lớn hơn mức này để nhận đơn',
  })
  @IsInt({ message: 'Mức tối thiểu phải là số nguyên VND.' })
  @Min(0, { message: 'Mức tối thiểu không được âm.' })
  @Max(100000000, { message: 'Mức tối thiểu không vượt quá 100.000.000đ.' })
  minimumBalance;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsUUID,
  IsInt,
  Min,
  Max,
  Length,
  Matches,
  IsIn,
  IsOptional,
  IsBoolean,
  IsArray,
  ArrayMaxSize,
  ArrayUnique,
} from 'class-validator';

export class BankAccountInputDto {
  @ApiPropertyOptional({ type: String }) @IsOptional() @IsUUID('4') accountId;
  @ApiPropertyOptional({ type: String }) @IsOptional() @IsUUID('4') evidenceId;
  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @IsBoolean()
  defaultRequested;

  @ApiProperty({ type: String })
  @IsUUID('4', { message: 'Ngân hàng không hợp lệ' })
  bankId;
  @ApiProperty({
    type: String,
    description: 'Số tài khoản 6–32 chữ số; áp dụng thêm quy tắc của ngân hàng',
  })
  @IsString()
  @Matches(/^\d{6,32}$/, { message: 'Số tài khoản cần từ 6 đến 32 chữ số' })
  accountNumber;
  @ApiProperty({ type: String })
  @IsString()
  @Length(2, 100)
  @Matches(/^[\p{L}\p{M} .'-]+$/u, {
    message: 'Tên chủ tài khoản không hợp lệ',
  })
  holderName;
  @ApiProperty({ type: Number }) @IsInt() @Min(0) expectedRevision;
}
export class SubmitBankAccountDto extends BankAccountInputDto {
  @ApiPropertyOptional({ type: String }) @IsOptional() @IsUUID('4') challengeId;
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  @Matches(/^\d{6}$/, { message: 'Mã OTP gồm 6 chữ số' })
  code;
  @ApiProperty({ type: String }) @IsUUID('4') clientRequestId;
}
export class BankAccountActionDto {
  @ApiProperty({ type: String }) @IsUUID('4') accountId;
  @ApiProperty({ type: String, enum: ['DEFAULT', 'DEACTIVATE'] })
  @IsIn(['DEFAULT', 'DEACTIVATE'])
  action;
  @ApiProperty({ type: Number }) @IsInt() @Min(0) expectedRevision;
}
export class SubmitBankAccountActionDto extends BankAccountActionDto {
  @ApiProperty({ type: String }) @IsUUID('4') challengeId;
  @ApiProperty({ type: String }) @IsString() @Matches(/^\d{6}$/) code;
  @ApiProperty({ type: String }) @IsUUID('4') clientRequestId;
}
export class ReviewBankAccountDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @Length(10, 500)
  evidenceReviewNote;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Admin xác nhận đã đối soát thủ công trước khi duyệt',
  })
  @IsOptional()
  @IsBoolean()
  ownershipConfirmed;
  @ApiProperty({ type: String, enum: ['VERIFIED', 'REJECTED'] })
  @IsIn(['VERIFIED', 'REJECTED'])
  decision;
  @ApiProperty({ type: Number }) @IsInt() @Min(0) expectedRevision;
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  reason;
}
export class BankDto {
  @ApiProperty({ type: String })
  @IsString()
  @Matches(/^[A-Z0-9_-]{2,20}$/, {
    message: 'Mã ngân hàng gồm 2–20 ký tự A–Z, số, _ hoặc -',
  })
  code;
  @ApiProperty({ type: String }) @IsString() @Length(2, 120) name;
  @ApiProperty({ type: Boolean }) @IsBoolean() isActive;
  @ApiProperty({
    type: [Number],
    description:
      'Độ dài số tài khoản được chấp nhận; [] nếu chưa có quy tắc riêng',
  })
  @IsArray()
  @ArrayMaxSize(27)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(6, { each: true })
  @Max(32, { each: true })
  accountLengths;
}

import { IsString, Length, Matches } from 'class-validator';
import { Transform } from 'class-transformer';
import { SUPPORT_LIMITS } from '../domain/support.constants';

export class CreateSupportMessageDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Nội dung phản hồi phải là chuỗi ký tự' })
  @Length(1, SUPPORT_LIMITS.messageMax, {
    message: `Nội dung phản hồi cần từ 1 đến ${SUPPORT_LIMITS.messageMax} ký tự`,
  })
  body;

  @IsString({ message: 'Thiếu mã chống gửi trùng' })
  @Matches(/^[A-Za-z0-9-]{8,64}$/, {
    message: 'Mã chống gửi trùng không hợp lệ',
  })
  clientRequestId;
}

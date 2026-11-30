import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  SUPPORT_CATEGORIES,
  SUPPORT_LIMITS as L,
} from '../domain/support.constants';

const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);
const emptyToUndefined = ({ value }) =>
  value === '' || value === 'null' ? undefined : value;

// requesterId/status are intentionally absent: they come from the session and the FSM.
export class CreateSupportTicketDto {
  @IsIn(SUPPORT_CATEGORIES, { message: 'Loại vấn đề không hợp lệ' })
  category;

  @Transform(trim)
  @IsString({ message: 'Tiêu đề phải là chuỗi ký tự' })
  @Length(L.subjectMin, L.subjectMax, {
    message: `Tiêu đề cần từ ${L.subjectMin} đến ${L.subjectMax} ký tự`,
  })
  subject;

  @Transform(trim)
  @IsString({ message: 'Mô tả phải là chuỗi ký tự' })
  @Length(L.descriptionMin, L.descriptionMax, {
    message: `Mô tả cần từ ${L.descriptionMin} đến ${L.descriptionMax} ký tự`,
  })
  description;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsUUID('all', { message: 'Mã đơn hàng không hợp lệ' })
  orderId;

  @IsString({ message: 'Thiếu mã yêu cầu chống gửi trùng' })
  @Matches(/^[A-Za-z0-9-]{8,64}$/, {
    message: 'Mã yêu cầu chống gửi trùng không hợp lệ',
  })
  clientRequestId;

  // JSON string (multipart) or object; sanitised server-side to whitelisted keys only.
  @IsOptional()
  technicalContext;
}

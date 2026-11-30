import { IsString, Length } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { FEEDBACK_LIMITS as L } from '../feedback.constants';

const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);

export class ReplyFeedbackDto {
  @ApiProperty({ description: 'Nội dung phản hồi gửi khách hàng' })
  @Transform(trim)
  @IsString({ message: 'Nội dung phản hồi phải là chuỗi ký tự' })
  @Length(L.replyMin, L.replyMax, {
    message: `Phản hồi cần từ ${L.replyMin} đến ${L.replyMax} ký tự`,
  })
  reply;
}

import { IsIn, IsString, Length } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { FEEDBACK_CATEGORIES, FEEDBACK_LIMITS as L } from '../feedback.constants';

const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);

export class CreateFeedbackDto {
  @ApiProperty({ enum: FEEDBACK_CATEGORIES, description: 'Phân loại góp ý' })
  @IsIn(FEEDBACK_CATEGORIES, { message: 'Loại góp ý không hợp lệ' })
  category;

  @ApiProperty({ description: 'Tiêu đề góp ý' })
  @Transform(trim)
  @IsString({ message: 'Tiêu đề phải là chuỗi ký tự' })
  @Length(L.titleMin, L.titleMax, {
    message: `Tiêu đề cần từ ${L.titleMin} đến ${L.titleMax} ký tự`,
  })
  title;

  @ApiProperty({ description: 'Nội dung chi tiết góp ý' })
  @Transform(trim)
  @IsString({ message: 'Nội dung phải là chuỗi ký tự' })
  @Length(L.contentMin, L.contentMax, {
    message: `Nội dung góp ý cần từ ${L.contentMin} đến ${L.contentMax} ký tự`,
  })
  content;
}

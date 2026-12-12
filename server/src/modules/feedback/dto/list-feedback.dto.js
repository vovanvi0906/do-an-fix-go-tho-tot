import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES } from '../feedback.constants';

const emptyToUndefined = ({ value }) =>
  value === '' || value === 'ALL' ? undefined : value;

export class ListFeedbackDto {
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsIn(FEEDBACK_STATUSES, { message: 'Trạng thái không hợp lệ' })
  status;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsIn(FEEDBACK_CATEGORIES, { message: 'Loại góp ý không hợp lệ' })
  category;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : undefined))
  @IsOptional()
  @IsString()
  search;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  dateFrom;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  dateTo;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}

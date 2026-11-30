import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  IsISO8601,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  SUPPORT_CATEGORIES,
  SUPPORT_LIMITS,
  SUPPORT_STATUSES,
} from '../domain/support.constants';

export class ListSupportTicketsDto {
  @IsOptional()
  @IsIn([...SUPPORT_STATUSES, 'ALL'], {
    message: 'Trạng thái lọc không hợp lệ',
  })
  status;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Trang phải là số nguyên' })
  @Min(1, { message: 'Trang phải lớn hơn 0' })
  page;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Số bản ghi phải là số nguyên' })
  @Min(1)
  @Max(SUPPORT_LIMITS.pageMax, {
    message: `Tối đa ${SUPPORT_LIMITS.pageMax} bản ghi mỗi trang`,
  })
  limit;
}

export class AdminListSupportTicketsDto extends ListSupportTicketsDto {
  @IsOptional()
  @IsIn([...SUPPORT_CATEGORIES, 'ALL'], {
    message: 'Loại vấn đề lọc không hợp lệ',
  })
  category;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Từ khóa tìm kiếm tối đa 100 ký tự' })
  search;

  @IsOptional()
  @IsISO8601({}, { message: 'Ngày bắt đầu không hợp lệ' })
  from;

  @IsOptional()
  @IsISO8601({}, { message: 'Ngày kết thúc không hợp lệ' })
  to;

  @IsOptional()
  @IsIn(['ALL', 'ME', 'UNASSIGNED'], {
    message: 'Bộ lọc người phụ trách không hợp lệ',
  })
  assignee;

  @IsOptional()
  @IsIn(['createdAt', 'lastActivityAt'], {
    message: 'Trường sắp xếp không hợp lệ',
  })
  sortBy;

  @IsOptional()
  @IsIn(['asc', 'desc'], { message: 'Chiều sắp xếp không hợp lệ' })
  sortOrder;
}

export class ListMessagesDto {
  @IsOptional()
  @IsISO8601({}, { message: 'Mốc thời gian không hợp lệ' })
  after;
}

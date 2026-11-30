import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import {
  APPROVAL_STATUSES,
  WORKER_SERVICE_LIMITS as L,
} from '../domain/worker-service.constants';

const ID = /^[A-Za-z0-9_-]{1,64}$/;

// workerId is intentionally absent everywhere: identity always comes from the JWT session.
export class RequestServicesDto {
  @IsArray({ message: 'serviceIds phải là một mảng' })
  @ArrayMinSize(1, { message: 'Vui lòng chọn ít nhất 1 dịch vụ' })
  @ArrayMaxSize(L.requestMax, {
    message: `Tối đa ${L.requestMax} dịch vụ mỗi lần đăng ký`,
  })
  @ArrayUnique({ message: 'Danh sách dịch vụ bị trùng' })
  @Matches(ID, { each: true, message: 'Mã dịch vụ không hợp lệ' })
  serviceIds;
}

export class AvailabilityDto {
  @IsBoolean({ message: 'isAvailable phải là true hoặc false' })
  isAvailable;
}

export class RejectServiceDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Lý do từ chối phải là chuỗi ký tự' })
  @Length(L.reasonMin, L.reasonMax, {
    message: `Lý do từ chối cần từ ${L.reasonMin} đến ${L.reasonMax} ký tự`,
  })
  reason;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  expectedVersion;
}

export class ApproveServiceDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  expectedVersion;
}

export class BulkApproveDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(L.bulkMax, { message: `Tối đa ${L.bulkMax} yêu cầu mỗi lần` })
  @ArrayUnique()
  @Matches(ID, { each: true, message: 'Mã yêu cầu không hợp lệ' })
  ids;
}

export class AdminListServiceRequestsDto {
  @IsOptional()
  @Matches(ID, { message: 'Mã hồ sơ thợ không hợp lệ' })
  workerId;

  @IsOptional()
  @IsIn([...APPROVAL_STATUSES, 'ALL'], {
    message: 'Trạng thái lọc không hợp lệ',
  })
  status;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search;

  @IsOptional()
  @Matches(ID, { message: 'Danh mục không hợp lệ' })
  categoryId;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(L.pageMax)
  limit;
}

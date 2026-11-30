import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { SUPPORT_LIMITS, SUPPORT_STATUSES } from '../domain/support.constants';

const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateSupportStatusDto {
  @IsIn(SUPPORT_STATUSES, { message: 'Trạng thái không hợp lệ' })
  status;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'Ghi chú phải là chuỗi ký tự' })
  @MaxLength(SUPPORT_LIMITS.noteMax, {
    message: `Ghi chú tối đa ${SUPPORT_LIMITS.noteMax} ký tự`,
  })
  note;

  // Optimistic concurrency: the version the admin was looking at.
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Phiên bản dữ liệu không hợp lệ' })
  @Min(0)
  expectedVersion;
}

export class AssignSupportTicketDto {
  // null = unassign.
  @ValidateIf((o) => o.adminId !== null)
  @IsUUID('all', { message: 'Người phụ trách không hợp lệ' })
  adminId;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Phiên bản dữ liệu không hợp lệ' })
  @Min(0)
  expectedVersion;
}

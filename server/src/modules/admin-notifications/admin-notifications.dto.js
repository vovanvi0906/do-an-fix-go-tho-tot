import { IsIn, IsOptional, IsString, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export const ADMIN_SECTIONS = ['users', 'workers', 'worker-services', 'face-reviews', 'bank-accounts', 'categories', 'services', 'orders', 'payments', 'vouchers', 'commissions', 'disputes', 'support', 'feedback', 'reports', 'settings'];
export class SeenAdminNotificationsDto {
  @ApiPropertyOptional({ type: String, enum: ADMIN_SECTIONS })
  @IsOptional() @IsIn(ADMIN_SECTIONS)
  section;
  @ApiProperty({ type: String, description: 'Mốc thông báo đã tải; không đánh dấu các thay đổi đến sau' })
  @IsString() @Matches(/^[0-9]{1,19}$/)
  throughSequence;
}

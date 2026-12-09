import { IsNotEmpty, IsString, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DiagnoseOrderDto {
  @ApiProperty({
    type: String,
    description: 'URL HTTPS của ảnh đối tượng cần nhận diện',
    example: 'https://storage.fixgo.vn/issues/cb-chap-chay.jpg',
  })
  @IsString({ message: 'imageUrl phải là chuỗi ký tự hợp lệ' })
  @IsNotEmpty({ message: 'imageUrl không được để trống' })
  imageUrl;

  @ApiPropertyOptional({
    type: String,
    description: 'Ghi chú thủ công cho thợ; không dùng để chẩn đoán bằng AI',
    example: 'Aptomat tổng trong nhà bị nổ lép bép và bốc khói đen',
  })
  @IsOptional()
  @IsString({ message: 'description phải là chuỗi ký tự' })
  description;

  @ApiPropertyOptional({
    type: Object,
    description:
      'Xác nhận đối tượng/dịch vụ: categoryId, targetId, serviceId. Không nhận symptom/damage answers.',
  })
  @IsOptional()
  @IsObject()
  answers;
}

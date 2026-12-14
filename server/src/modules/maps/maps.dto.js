import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
export class AddressSearchDto {
  @ApiProperty({ type: String, description: 'Địa chỉ hoặc địa điểm cần tìm tại Việt Nam' })
  @IsString()
  @MinLength(3)
  @MaxLength(250)
  text;
  @ApiPropertyOptional({ type: Number, description: 'Vĩ độ để ưu tiên kết quả gần ghim hiện tại' })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat;
  @ApiPropertyOptional({
    type: Number,
    description: 'Kinh độ để ưu tiên kết quả gần ghim hiện tại',
  })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng;
}
export class AddressPlaceDto {
  @ApiProperty({ type: String, description: 'Mã địa điểm được chọn từ kết quả tìm kiếm' })
  @IsString()
  @MinLength(1)
  @MaxLength(4096)
  referenceId;
}
export class AddressReverseDto {
  @ApiProperty({ type: Number, description: 'Vĩ độ của ghim cần tra địa chỉ' })
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat;
  @ApiProperty({ type: Number, description: 'Kinh độ của ghim cần tra địa chỉ' })
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng;
}

import { BadRequestException, ParseUUIDPipe } from '@nestjs/common';

export const supportIdPipe = () =>
  new ParseUUIDPipe({
    exceptionFactory: () =>
      new BadRequestException({
        code: 'SUPPORT_ID_INVALID',
        message: 'Mã yêu cầu hỗ trợ không hợp lệ',
      }),
  });

import { ForbiddenException } from '@nestjs/common';
import { REQUESTER_ROLES } from './support.constants';

export function assertRequester(user) {
  if (!REQUESTER_ROLES.includes(user?.role)) {
    throw new ForbiddenException({
      code: 'SUPPORT_REQUESTER_ONLY',
      message: 'Chỉ thợ hoặc khách hàng mới gửi được yêu cầu hỗ trợ',
    });
  }
}

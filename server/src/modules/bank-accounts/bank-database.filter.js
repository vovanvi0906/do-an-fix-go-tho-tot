import { Catch } from '@nestjs/common';
import { Prisma } from '@prisma/client';
// Deployment/schema errors must not expose Prisma queries or financial payloads.
@Catch(Prisma.PrismaClientKnownRequestError)
export class BankDatabaseFilter {
  catch(error, host) {
    const missing = ['P2021', 'P2022'].includes(error.code);
    const conflict = error.code === 'P2002';
    host
      .switchToHttp()
      .getResponse()
      .status(missing ? 503 : conflict ? 409 : 500)
      .json({
        statusCode: missing ? 503 : conflict ? 409 : 500,
        message: missing
          ? 'Chức năng ngân hàng đang chờ cập nhật cơ sở dữ liệu. Vui lòng liên hệ quản trị viên.'
          : conflict
            ? 'Thông tin đã tồn tại hoặc vừa thay đổi. Vui lòng tải lại.'
            : 'Chưa xử lý được dữ liệu ngân hàng. Vui lòng thử lại.',
      });
  }
}

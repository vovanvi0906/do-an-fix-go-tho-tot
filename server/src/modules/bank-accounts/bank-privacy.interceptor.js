import { Injectable } from '@nestjs/common';
@Injectable()
export class BankPrivacyInterceptor {
  intercept(context, next) {
    context.switchToHttp().getResponse().setHeader('Cache-Control', 'no-store');
    return next.handle();
  }
}

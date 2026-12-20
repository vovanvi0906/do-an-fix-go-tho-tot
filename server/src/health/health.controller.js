import { Controller, Get, Dependencies, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma.service';
import { RedisService } from '../infrastructure/redis/redis.service';

@Controller('health')
@Dependencies(PrismaService, RedisService)
export class HealthController {
  constructor(prisma, redis) { this.prisma = prisma; this.redis = redis; }

  @Get('ready')
  async ready() {
    let timer;
    try {
      await Promise.race([
        Promise.all([this.prisma.$queryRaw`SELECT 1`, this.redis.getClient().ping()]),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 2500); }),
      ]);
      return { status: 'ready' };
    } catch { throw new ServiceUnavailableException('Dependencies unavailable'); }
    finally { clearTimeout(timer); }
  }

  @Get()
  check() {
    return {
      status: 'ok',
    };
  }
}

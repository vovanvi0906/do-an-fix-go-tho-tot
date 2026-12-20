import { AdminGateway } from './admin.gateway';
import { JwtService } from '@nestjs/jwt';

test('production root admin namespace rejects anonymous, refresh and non-admin sockets', async () => {
  const previousEnv = process.env.NODE_ENV, previousSecret = process.env.JWT_SECRET;
  process.env.NODE_ENV = 'production'; process.env.JWT_SECRET = 'synthetic-deployment-test-secret'.repeat(2);
  try {
    const prisma = { user: { findUnique: jest.fn().mockResolvedValue({ role: 'CUSTOMER', status: 'ACTIVE' }) } };
    const jwt = new JwtService({ secret: process.env.JWT_SECRET });
    let middleware;
    new AdminGateway(prisma).afterInit({ use: fn => { middleware = fn; } });
    for (const token of ['', jwt.sign({ sub: 'test', type: 'refresh' }, { expiresIn: '5m' }), jwt.sign({ sub: 'test' }, { expiresIn: '5m' })]) {
      const next = jest.fn();
      await middleware({ handshake: { auth: { token } }, data: {} }, next);
      expect(next.mock.calls[0][0]).toEqual(new Error('UNAUTHORIZED'));
    }
    prisma.user.findUnique.mockResolvedValue({ role: 'ADMIN', status: 'ACTIVE' });
    const client = { handshake: { auth: { token: 'Bearer ' + jwt.sign({ sub: 'admin-test' }, { expiresIn: '5m' }) } }, data: {}, disconnect: jest.fn() };
    const next = jest.fn(); await middleware(client, next);
    expect(next).toHaveBeenCalledWith(); expect(client.data.adminId).toBe('admin-test');
    clearTimeout(client.authExpiryTimer);
  } finally {
    if (previousEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previousEnv;
    if (previousSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previousSecret;
  }
});

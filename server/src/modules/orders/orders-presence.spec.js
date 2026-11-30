import { OrderGateway } from './orders.gateway';

describe('Worker availability is independent from socket presence', () => {
  it('keeps availability after background disconnects, reconnects and a server restart', () => {
    jest.useFakeTimers();
    try {
      const prisma = { workerProfile: { updateMany: jest.fn() } };
      const gateway = new OrderGateway({}, prisma);
      gateway.afterInit({ use: jest.fn() });
      gateway.trackWorkerConnect('worker', 'socket-1');
      gateway.trackWorkerConnect('worker', 'socket-2');
      gateway.trackWorkerDisconnect('worker', 'socket-1');
      expect(gateway.workerSockets.get('worker').size).toBe(1);
      gateway.trackWorkerDisconnect('worker', 'socket-2');
      jest.advanceTimersByTime(120000);
      expect(prisma.workerProfile.updateMany).not.toHaveBeenCalled();
      expect(gateway.workerSockets.has('worker')).toBe(false);
      gateway.trackWorkerConnect('worker', 'reconnected');
      expect(gateway.workerSockets.get('worker').has('reconnected')).toBe(true);
    } finally { jest.useRealTimers(); }
  });
});

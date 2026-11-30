import { WorkersService } from './workers.service';

describe('Background worker GPS', () => {
  let service, profile, gateway;
  beforeEach(() => {
    profile = { findUnique: jest.fn(async () => ({ id: 'worker' })), updateMany: jest.fn(async () => ({ count: 1 })) };
    gateway = { emitNearbyWorkersChanged: jest.fn() };
    service = new WorkersService({ workerProfile: profile }, {}, {}, null, gateway);
  });
  it('updates only the authenticated worker who is still enabled and approved', async () => {
    await expect(service.updatePresence('user', { lat: 10.8, lng: 106.7 })).resolves.toMatchObject({ success: true, data: { status: 'ok', isOnline: true } });
    expect(profile.findUnique).toHaveBeenCalledWith({ where: { userId: 'user' }, select: { id: true } });
    expect(profile.updateMany).toHaveBeenCalledWith({ where: { id: 'worker', isOnline: true, approvalStatus: 'APPROVED', user: { status: 'ACTIVE' } }, data: { currentLat: 10.8, currentLng: 106.7 } });
    expect(gateway.emitNearbyWorkersChanged).toHaveBeenCalledWith(expect.objectContaining({ workerId: 'worker', lat: 10.8 }));
  });
  it('ignores a callback after the worker has turned availability off', async () => {
    profile.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.updatePresence('user', { lat: 10.8, lng: 106.7 })).resolves.toMatchObject({ success: true, data: { status: 'ignored', isOnline: false } });
    expect(gateway.emitNearbyWorkersChanged).not.toHaveBeenCalled();
  });
  it.each([{ lat: 91, lng: 106 }, { lat: 10, lng: NaN }, { lat: 10, lng: 181 }, { lat: 10 }, { lat: 10, lng: 106, isOnline: true }, { lat: 10, lng: 106, workerId: 'another' }])('rejects invalid or identity-changing input %j', async body => {
    await expect(service.updatePresence('user', body)).rejects.toThrow();
    expect(profile.updateMany).not.toHaveBeenCalled();
  });
});

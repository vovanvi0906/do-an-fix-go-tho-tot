import { WorkersService } from './workers.service';

describe('Worker one-scan availability and legacy check-in', () => {
  let prisma, ai, service, worker;
  beforeEach(() => {
    worker = { id: 'w1', userId: 'u1', faceProfile: { facePhotoUrl: 'reference' },
      faceVerifiedAt: new Date(), user: { status: 'ACTIVE' }, approvalStatus: 'APPROVED', workerServices: [{}],
      workerWallet: { balance: 600000 } };
    prisma = { workerProfile: { findUnique: jest.fn(async () => worker), update: jest.fn(async ({ data }) => data) },
      // Eligible = APPROVED + available + offered worker services (see worker-services/domain/eligibility).
      workerService: { count: jest.fn(async () => 1) },
      workerWallet: { findUnique: jest.fn(async () => worker.workerWallet) },
      systemSetting: { findFirst: jest.fn(async () => ({ workerMinimumBalance: 500000 })) },
      review: { aggregate: jest.fn(async () => ({ _avg: { rating: 5 }, _count: { _all: 0 } })) } };
    ai = { confidenceThreshold: 0.6, verifyFace: jest.fn(async () => ({ verified: true, confidence: 0.9 })) };
    service = new WorkersService(prisma, {}, ai);
  });
  it('AC-03 permits online without a Daily proof or legacy timestamp', async () => {
    worker.faceVerifiedAt = null;
    await expect(service.updateAvailability('u1', { isOnline: true, lat: 10.8, lng: 106.7 })).resolves.toMatchObject({ isOnline: true });
  });
  it('refuses going online when no approved, available service remains', async () => {
    prisma.workerService.count.mockResolvedValueOnce(0);
    await expect(service.updateAvailability('u1', { isOnline: true, lat: 10.8, lng: 106.7 })).rejects.toThrow(/dịch vụ nào đang hoạt động/);
    expect(prisma.workerService.count).toHaveBeenCalledWith({ where: expect.objectContaining({ workerId: 'w1', approvalStatus: 'APPROVED', isAvailable: true }) });
  });
  it('permits going offline without a Daily proof', async () => {
    await expect(service.updateAvailability('u1', { isOnline: false })).resolves.toMatchObject({ isOnline: false });
  });
  it.each([
    ['GPS', () => {}, { isOnline: true }],
    ['active', () => { worker.user.status = 'BLOCKED'; }, { isOnline: true, lat: 10, lng: 106 }],
    ['approved', () => { worker.approvalStatus = 'PENDING'; }, { isOnline: true, lat: 10, lng: 106 }],
    ['services', () => { worker.workerServices = []; prisma.workerService.count.mockResolvedValue(0); }, { isOnline: true, lat: 10, lng: 106 }],
  ])('AC-03 retains %s gate', async (_name, change, input) => {
    change();
    await expect(service.updateAvailability('u1', input)).rejects.toThrow();
    expect(prisma.workerProfile.update).not.toHaveBeenCalled();
  });
  it('does not grant check-in when AI fails', async () => {
    ai.verifyFace.mockResolvedValue({ verified: false, confidence: 0 });
    await expect(service.verifyFaceDaily('u1', 'selfie')).rejects.toThrow('Chưa xác thực');
    expect(prisma.workerProfile.update).not.toHaveBeenCalled();
  });
  it('compares reference without fallback but never grants from legacy response', async () => {
    await expect(service.verifyFaceDaily('u1', 'selfie')).rejects.toThrow('Chưa xác thực');
    expect(ai.verifyFace).toHaveBeenCalledWith('w1', 'selfie', 'reference', { allowFallback: false });
  });

  it('broadcasts realtime nearby workers event on availability change and returns real nearby metrics', async () => {
    const orderGateway = { emitNearbyWorkersChanged: jest.fn() };
    prisma.$queryRaw = jest.fn(async () => [
      { id: 'w1', userId: 'u1', fullName: 'Thợ Thật', avatarUrl: null, currentLat: 10.8, currentLng: 106.7, ratingAvg: 4.8, totalReviews: 5, skills: ['Sửa điện'], isOnline: true, distance_km: 1.24 },
      { id: 'w2', userId: 'u2', fullName: 'Thợ Mới', avatarUrl: '', currentLat: 10.81, currentLng: 106.71, ratingAvg: 0, totalReviews: 0, skills: [], isOnline: true, distance_km: 2.0 },
    ]);
    prisma.order = { groupBy: jest.fn(async () => [{ workerId: 'w1', _count: { _all: 7 } }]) };

    const rtService = new WorkersService(prisma, {}, ai, null, orderGateway);
    await rtService.updateAvailability('u1', { isOnline: true, lat: 10.8, lng: 106.7 });
    expect(orderGateway.emitNearbyWorkersChanged).toHaveBeenCalledWith(expect.objectContaining({ workerId: 'w1', isOnline: true }));

    const nearby = await rtService.findNearby(10.8, 106.7, 15);
    expect(nearby).toEqual([
      expect.objectContaining({ id: 'w1', rating: 4.8, totalReviews: 5, completedJobs: 7, distanceKm: 1.2, avatarUrl: null }),
      expect.objectContaining({ id: 'w2', rating: 0, totalReviews: 0, completedJobs: 0, distanceKm: 2 }),
    ]);
  });

  it('includes live walletBalance, minimumBalance and canAcceptOrders in getProfile and gates low balance online', async () => {
    const profile = await service.getProfile('u1');
    expect(profile).toMatchObject({
      walletBalance: 600000,
      minimumBalance: 500000,
      canAcceptOrders: true,
    });

    worker.workerWallet.balance = 500000;
    await expect(
      service.updateAvailability('u1', { isOnline: true, lat: 10.8, lng: 106.7 }),
    ).rejects.toThrow(/500\.000đ|500,000đ|Ví phải trên/);
  });
});

import { boot, statusOf } from './harness';

describe('Admin per-service review', () => {
  let h;
  let fixRow;
  let maintainRow;
  beforeAll(async () => {
    h = await boot(`rev-${Date.now()}`);
    await h.call('post', '/workers/me/service-requests', h.wa).send({ serviceIds: [h.s.fix.id, h.s.maintain.id, h.s.noTarget.id] }).expect(201);
    // A DRAFT application's services must NOT appear in the per-service queue.
    await h.db.workerService.create({ data: { workerId: h.wd.profile.id, serviceId: h.s.fix.id } });
    const rows = await h.db.workerService.findMany({ where: { workerId: h.wa.profile.id } });
    fixRow = rows.find((r) => r.serviceId === h.s.fix.id);
    maintainRow = rows.find((r) => r.serviceId === h.s.maintain.id);
  });
  afterAll(async () => { await h?.app.close(); await h?.db.$disconnect(); });
  const toWorker = () => h.emitted.filter((e) => e.room === `user:${h.wa.id}` && e.event === 'worker-service:updated');

  it('lists PENDING requests of approved partners with stats over the whole filter', async () => {
    const res = await h.call('get', `/admin/worker-service-requests?search=${encodeURIComponent(`Thợ A ${h.tag}`)}`, h.admin1).expect(200);
    expect(res.body.stats).toMatchObject({ PENDING: 3, APPROVED: 1, REJECTED: 0 });
    expect(res.body.data.every((x) => x.worker.id === h.wa.profile.id && x.status === 'PENDING')).toBe(true);
    const all = await h.call('get', '/admin/worker-service-requests?limit=50', h.admin1).expect(200);
    expect(all.body.data.some((x) => x.worker.id === h.wd.profile.id)).toBe(false);
    await h.call('get', '/admin/worker-service-requests?status=NOPE', h.admin1).expect(400);
  });

  it('filters the review queue and counts by canonical worker ID', async () => {
    const res = await h.call('get', `/admin/worker-service-requests?workerId=${h.wa.profile.id}`, h.admin1).expect(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data.every(row => row.worker.id === h.wa.profile.id)).toBe(true);
    expect(res.body.stats).toMatchObject({ PENDING: 3, APPROVED: 1 });
    const other = await h.call('get', `/admin/worker-service-requests?workerId=${h.wb.profile.id}`, h.admin1).expect(200);
    expect(other.body.data).toEqual([]);
    expect(other.body.stats.PENDING).toBe(0);
    await h.call('get', '/admin/worker-service-requests?workerId=invalid%2Fid', h.admin1).expect(400);
    await h.call('get', `/admin/worker-service-requests?workerId=${h.wa.profile.id}`, h.wb).expect(403);
  });

  it('TC-10: approves once, notifies the right worker once, replay is a no-op', async () => {
    const res = await h.call('patch', `/admin/worker-service-requests/${fixRow.id}/approve`, h.admin1).send({ expectedVersion: fixRow.version }).expect(200);
    expect(res.body).toMatchObject({ changed: true, item: { status: 'ACTIVE' } });
    const replay = await h.call('patch', `/admin/worker-service-requests/${fixRow.id}/approve`, h.admin1).send({}).expect(200);
    expect(replay.body.changed).toBe(false);
    expect(toWorker()).toHaveLength(1);
    expect(toWorker()[0].payload).toMatchObject({ type: 'WORKER_SERVICE_APPROVED', serviceName: expect.stringContaining('Sửa chữa máy lạnh') });
    expect(h.emitted.some((e) => e.room === `user:${h.wb.id}`)).toBe(false);
    expect((await h.db.workerProfile.findUnique({ where: { id: h.wa.profile.id } })).approvalStatus).toBe('APPROVED');
  });

  it('TC-11/12: rejects with a mandatory reason the worker can read', async () => {
    await h.call('patch', `/admin/worker-service-requests/${maintainRow.id}/reject`, h.admin1).send({ reason: '' }).expect(400);
    await h.call('patch', `/admin/worker-service-requests/${maintainRow.id}/reject`, h.admin1).send({ reason: 'Chưa có kinh nghiệm bảo trì hệ thống' }).expect(200);
    await h.call('patch', `/admin/worker-service-requests/${maintainRow.id}/approve`, h.admin1).send({}).expect(409);
    const mine = await h.call('get', '/workers/me/services', h.wa).expect(200);
    const item = mine.body.data.find((x) => x.serviceId === h.s.maintain.id);
    expect(item).toMatchObject({ status: 'REJECTED', rejectionReason: 'Chưa có kinh nghiệm bảo trì hệ thống', actions: { resubmit: true } });
  });

  it('SVC-FIX-02: review outcomes appear in my service events (owner only), newest first', async () => {
    const res = await h.call('get', '/workers/me/service-events', h.wa).expect(200);
    expect(res.body.items.map((e) => e.type)).toEqual(['REJECTED', 'APPROVED']);
    expect(res.body.items[0]).toMatchObject({ reason: 'Chưa có kinh nghiệm bảo trì hệ thống', serviceName: expect.stringContaining('Bảo trì') });
    expect((await h.call('get', '/workers/me/service-events', h.wb).expect(200)).body.items).toEqual([]);
    await h.call('get', '/workers/me/service-events', h.admin1).expect(403);
  });

  it('TC-13: resubmits a rejected service back to PENDING, keeping the history', async () => {
    await h.call('post', '/workers/me/service-requests', h.wa).send({ serviceIds: [h.s.maintain.id] }).expect(201);
    const mine = await h.call('get', '/workers/me/services', h.wa).expect(200);
    expect(statusOf(mine, h.s.maintain.id)).toBe('PENDING');
    const detail = await h.call('get', `/admin/worker-service-requests/workers/${h.wa.profile.id}`, h.admin1).expect(200);
    const actions = detail.body.history.filter((x) => x.serviceName?.includes('Bảo trì')).map((x) => x.action);
    expect(actions).toEqual(['RESUBMITTED', 'REJECTED', 'REQUESTED']);
    expect(detail.body.summary.ACTIVE).toBeGreaterThanOrEqual(2);
  });

  it('TC-25: two admins deciding concurrently produce exactly one decision', async () => {
    const row = await h.db.workerService.findFirst({ where: { workerId: h.wa.profile.id, serviceId: h.s.noTarget.id } });
    const [a, b] = await Promise.all([
      h.call('patch', `/admin/worker-service-requests/${row.id}/approve`, h.admin1).send({}),
      h.call('patch', `/admin/worker-service-requests/${row.id}/reject`, h.admin2).send({ reason: 'Không phù hợp hồ sơ' }),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const decisions = await h.db.workerServiceAudit.count({ where: { workerServiceId: row.id, action: { in: ['APPROVED', 'REJECTED'] } } });
    expect(decisions).toBe(1);
  });

  it('bulk approve decides each id independently', async () => {
    const row = await h.db.workerService.findFirst({ where: { workerId: h.wa.profile.id, serviceId: h.s.maintain.id } });
    const res = await h.call('post', '/admin/worker-service-requests/bulk-approve', h.admin1).send({ ids: [row.id, fixRow.id, 'missing-id'] }).expect(200);
    expect(res.body.approved).toBe(1);
    expect(res.body.results.find((r) => r.id === 'missing-id').ok).toBe(false);
  });
});

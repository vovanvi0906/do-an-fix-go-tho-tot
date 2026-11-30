import { boot, ticketBody, rid } from './support-harness';

// Full loop: Worker gửi → Admin tiếp nhận → phản hồi → giải quyết → Worker nhận thông báo, xem, đóng.
describe('Support tickets — Worker → Backend → Admin → Worker', () => {
  let h;
  let ticket;
  const T = 'af';
  const toWorker = () => h.emitted.filter((e) => e.room === `user:${h.workerA.id}`);
  const status = (user, body) => h.call('patch', `/admin/support/tickets/${ticket.id}/status`, user).send(body);
  beforeAll(async () => {
    h = await boot(`${T}-${Date.now()}`);
    const res = await h.call('post', '/support/tickets', h.workerA).send(ticketBody(T, { category: 'ORDER', orderId: h.orderA.id }));
    ticket = res.body.ticket;
  });
  afterAll(async () => { await h?.app.close(); await h?.db.$disconnect(); });

  it('admin list shows stats over all matching rows and requester info', async () => {
    const res = await h.call('get', `/admin/support/tickets?search=${ticket.ticketCode}&limit=1`, h.admin1).expect(200);
    expect(res.body.data[0]).toMatchObject({ id: ticket.id, requesterRole: 'WORKER', requester: { id: h.workerA.id } });
    expect(res.body.stats).toMatchObject({ OPEN: 1, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 0 });
    const byOrder = await h.call('get', `/admin/support/tickets?search=${h.orderA.id.slice(0, 8)}`, h.admin1).expect(200);
    expect(byOrder.body.data.map((t) => t.id)).toContain(ticket.id);
    await h.call('get', '/admin/support/tickets?category=NOPE', h.admin1).expect(400);
  });

  it('rejects invalid transitions and missing resolution notes', async () => {
    await status(h.admin1, { status: 'RESOLVED', note: 'x' }).expect(409);
    await status(h.admin1, { status: 'CLOSED' }).expect(400);
    await status(h.admin1, { status: 'DONE' }).expect(400);
  });

  it('accepts once (assigns self), replay does not duplicate history or notifications', async () => {
    const res = await status(h.admin1, { status: 'IN_PROGRESS', expectedVersion: 0 }).expect(200);
    expect(res.body.ticket).toMatchObject({ status: 'IN_PROGRESS', assignedAdmin: { id: h.admin1.id }, version: 1 });
    const notified = toWorker().length;
    await status(h.admin1, { status: 'IN_PROGRESS', expectedVersion: 0 }).expect(200);
    expect(toWorker().length).toBe(notified);
    expect(await h.db.supportTicketHistory.count({ where: { ticketId: ticket.id, toStatus: 'IN_PROGRESS' } })).toBe(1);
  });

  it('stale version from a second admin gets 409', async () => {
    await h.call('patch', `/admin/support/tickets/${ticket.id}/assign`, h.admin2).send({ adminId: h.admin2.id, expectedVersion: 0 }).expect(409);
    const ok = await h.call('patch', `/admin/support/tickets/${ticket.id}/assign`, h.admin2).send({ adminId: h.admin2.id, expectedVersion: 1 }).expect(200);
    expect(ok.body.ticket.assignedAdmin.id).toBe(h.admin2.id);
    await h.call('patch', `/admin/support/tickets/${ticket.id}/assign`, h.admin2).send({ adminId: h.workerA.id }).expect(400);
  });

  it('admin reply is stored, notifies the right worker once, and shows as FixGo Hỗ trợ', async () => {
    const before = toWorker().length;
    const body = { body: 'Chúng tôi đang kiểm tra đối soát cho đơn này.', clientRequestId: rid(T) };
    const first = await h.call('post', `/admin/support/tickets/${ticket.id}/messages`, h.admin1).send(body).expect(201);
    const replay = await h.call('post', `/admin/support/tickets/${ticket.id}/messages`, h.admin1).send(body).expect(201);
    expect(replay.body).toMatchObject({ duplicate: true, message: { id: first.body.message.id } });
    expect(toWorker().length).toBe(before + 1);
    expect(toWorker().at(-1).payload).toMatchObject({ type: 'SUPPORT_TICKET_REPLIED', ticketId: ticket.id });
    expect(h.emitted.some((e) => e.room === `user:${h.workerB.id}`)).toBe(false);
    const list = await h.call('get', '/support/tickets', h.workerA).expect(200);
    expect(list.body.data.find((t) => t.id === ticket.id).hasUnreadUpdate).toBe(true);
    const detail = await h.call('get', `/support/tickets/${ticket.id}`, h.workerA).expect(200);
    expect(detail.body.messages.at(-1).sender).toMatchObject({ isStaff: true, displayName: 'FixGo Hỗ trợ', isMine: false });
    await h.call('post', `/support/tickets/${ticket.id}/read`, h.workerA).expect(200);
    const after = await h.call('get', '/support/tickets', h.workerA).expect(200);
    expect(after.body.data.find((t) => t.id === ticket.id).hasUnreadUpdate).toBe(false);
  });

  it('worker adds info; incremental fetch returns only newer messages', async () => {
    const detail = await h.call('get', `/support/tickets/${ticket.id}`, h.workerA).expect(200);
    const last = detail.body.messages.at(-1).createdAt;
    await h.call('post', `/support/tickets/${ticket.id}/messages`, h.workerA).send({ body: 'Mã giao dịch là FG-1', clientRequestId: rid(T) }).expect(201);
    const newer = await h.call('get', `/support/tickets/${ticket.id}/messages?after=${encodeURIComponent(last)}`, h.workerA).expect(200);
    expect(newer.body.data.map((m) => m.body)).toEqual(['Mã giao dịch là FG-1']);
    await h.call('post', `/support/tickets/${ticket.id}/close`, h.workerA).expect(409);
  });

  it('concurrent resolve by two admins writes exactly one RESOLVED history row', async () => {
    const results = await Promise.all([
      status(h.admin1, { status: 'RESOLVED', note: 'Đã đối soát, thu nhập đã ghi nhận.' }),
      status(h.admin2, { status: 'RESOLVED', note: 'Đã xử lý.' }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual(expect.arrayContaining([200]));
    results.forEach((r) => expect([200, 409]).toContain(r.status));
    expect(await h.db.supportTicketHistory.count({ where: { ticketId: ticket.id, toStatus: 'RESOLVED' } })).toBe(1);
    const order = await h.db.order.findUnique({ where: { id: h.orderA.id } });
    expect(order.status).toBe('COMPLETED'); // support actions never touch the order FSM
  });

  it('worker sees the resolution, closes it, and closed tickets reject replies', async () => {
    const detail = await h.call('get', `/support/tickets/${ticket.id}`, h.workerA).expect(200);
    expect(detail.body.ticket).toMatchObject({ status: 'RESOLVED', canClose: true });
    expect(detail.body.ticket.resolutionNote).toBeTruthy();
    const closed = await h.call('post', `/support/tickets/${ticket.id}/close`, h.workerA).expect(200);
    expect(closed.body.ticket).toMatchObject({ status: 'CLOSED', canReply: false });
    await h.call('post', `/support/tickets/${ticket.id}/close`, h.workerA).expect(200); // replay is a no-op
    await h.call('post', `/support/tickets/${ticket.id}/messages`, h.workerA).send({ body: 'thêm', clientRequestId: rid(T) }).expect(409);
    await h.call('post', `/admin/support/tickets/${ticket.id}/messages`, h.admin1).send({ body: 'thêm', clientRequestId: rid(T) }).expect(409);
    await status(h.admin1, { status: 'IN_PROGRESS', note: 'mở lại' }).expect(409);
    const audit = await h.call('get', `/admin/support/tickets/${ticket.id}`, h.admin1).expect(200);
    expect(audit.body.ticket.histories.map((x) => x.action)).toEqual(['CREATED', 'STATUS_CHANGED', 'ASSIGNED', 'STATUS_CHANGED', 'STATUS_CHANGED']);
  });
});

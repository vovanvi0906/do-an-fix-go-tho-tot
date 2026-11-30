import { boot, ticketBody, rid, PNG } from './support-harness';

describe('Support tickets — requester side (real PostgreSQL + HTTP + JWT)', () => {
  let h;
  const T = 'wf';
  beforeAll(async () => { h = await boot(`${T}-${Date.now()}`); });
  afterAll(async () => { await h?.app.close(); await h?.db.$disconnect(); });

  it('requires authentication and a requester role (forged ADMIN token claim is ignored)', async () => {
    await h.call('post', '/support/tickets').send(ticketBody(T)).expect(401);
    await h.call('post', '/support/tickets', h.admin1).send(ticketBody(T)).expect(403);
    await h.call('get', '/admin/support/tickets', h.workerA).expect(403);
  });

  it('creates a ticket in OPEN with a backend code and notifies staff once', async () => {
    const before = h.emitted.length;
    const res = await h.call('post', '/support/tickets', h.workerA).send(ticketBody(T)).expect(201);
    expect(res.body.duplicate).toBe(false);
    expect(res.body.ticket).toMatchObject({ status: 'OPEN', category: 'PAYMENT', canReply: true });
    expect(res.body.ticket.ticketCode).toMatch(/^HT\d{6}-[A-Z2-9]{5}$/);
    const events = h.emitted.slice(before);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ room: 'admin_orders_room', event: 'support:ticket_updated', payload: { type: 'SUPPORT_TICKET_CREATED' } });
    const history = await h.db.supportTicketHistory.findMany({ where: { ticketId: res.body.ticket.id } });
    expect(history).toEqual([expect.objectContaining({ action: 'CREATED', toStatus: 'OPEN', actorId: h.workerA.id })]);
  });

  it.each([
    ['missing subject', { subject: '' }],
    ['missing description', { description: '' }],
    ['invalid category', { category: 'REFUND_ME' }],
    ['client-supplied requesterId', { requesterId: 'someone-else' }],
    ['client-supplied status', { status: 'RESOLVED' }],
    ['too long description', { description: 'x'.repeat(2001) }],
  ])('rejects %s with 400', async (_name, extra) => {
    await h.call('post', '/support/tickets', h.workerA).send(ticketBody(T, extra)).expect(400);
  });

  it('links only orders owned by the requester', async () => {
    const ok = await h.call('post', '/support/tickets', h.workerA).send(ticketBody(T, { category: 'ORDER', orderId: h.orderA.id })).expect(201);
    expect(ok.body.ticket.order).toMatchObject({ id: h.orderA.id, code: `#${h.orderA.id.slice(0, 8).toUpperCase()}` });
    await h.call('post', '/support/tickets', h.workerA).send(ticketBody(T, { orderId: h.orderB.id })).expect(403);
    await h.call('post', '/support/tickets', h.workerA).send(ticketBody(T, { orderId: '00000000-0000-4000-8000-000000000000' })).expect(403);
  });

  it('is idempotent for repeated and concurrent submissions', async () => {
    const body = ticketBody(T);
    const responses = await Promise.all([1, 2, 3].map(() => h.call('post', '/support/tickets', h.workerA).send(body)));
    const ids = new Set(responses.map((r) => r.body.ticket?.id));
    expect(responses.every((r) => r.status === 201)).toBe(true);
    expect(ids.size).toBe(1);
    expect(await h.db.supportTicket.count({ where: { clientRequestId: body.clientRequestId } })).toBe(1);
    const again = await h.call('post', '/support/tickets', h.workerA).send(body).expect(201);
    expect(again.body.duplicate).toBe(true);
  });

  it('accepts a real PNG and stores it privately; rejects spoofed, oversized and too many files', async () => {
    const b = ticketBody(T, { category: 'TECHNICAL', technicalContext: JSON.stringify({ appVersion: '1.0.0', token: 'leak' }) });
    const send = (user) => Object.entries(b).reduce((r, [k, v]) => r.field(k, v), h.call('post', '/support/tickets', user));
    const ok = await send(h.workerA).attach('attachments', PNG, { filename: 'loi.png', contentType: 'image/png' }).expect(201);
    expect(ok.body.ticket.attachments[0]).toMatchObject({ fileName: 'loi.png', fileType: 'image/png' });
    expect(ok.body.ticket.attachments[0].url).toMatch(/^https:\/\/signed\.test\/fixgo\/support\//);
    const stored = await h.db.supportTicket.findUnique({ where: { id: ok.body.ticket.id } });
    expect(stored.technicalContext).toEqual({ appVersion: '1.0.0' });
    const uploads = h.storage.uploads.length;
    const fresh = () => Object.entries(ticketBody(T)).reduce((r, [k, v]) => r.field(k, v), h.call('post', '/support/tickets', h.workerA));
    await fresh().attach('attachments', Buffer.from('not an image'), { filename: 'x.png', contentType: 'image/png' }).expect(400);
    await fresh().attach('attachments', Buffer.from('%PDF-1.4'), { filename: 'x.pdf', contentType: 'application/pdf' }).expect(400);
    await fresh().attach('attachments', Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]), { filename: 'big.png', contentType: 'image/png' }).expect(413);
    const many = [1, 2, 3, 4].reduce((r, i) => r.attach('attachments', PNG, { filename: `${i}.png`, contentType: 'image/png' }), fresh());
    await many.expect(400);
    expect(h.storage.uploads.length).toBe(uploads);
  });

  it('does not persist a ticket when storage upload fails', async () => {
    h.storage.fail = true;
    const b = ticketBody(T);
    const req = Object.entries(b).reduce((r, [k, v]) => r.field(k, v), h.call('post', '/support/tickets', h.workerA));
    const res = await req.attach('attachments', PNG, { filename: 'a.png', contentType: 'image/png' });
    h.storage.fail = false;
    expect(res.status).toBe(502);
    expect(JSON.stringify(res.body)).not.toMatch(/boom|stack/);
    expect(await h.db.supportTicket.count({ where: { clientRequestId: b.clientRequestId } })).toBe(0);
  });

  it('lists only my tickets with status filter and pagination; another worker gets 404', async () => {
    const mine = await h.call('get', '/support/tickets?limit=2&page=1', h.workerA).expect(200);
    expect(mine.body.pagination).toMatchObject({ page: 1, limit: 2 });
    expect(mine.body.data).toHaveLength(2);
    const all = await h.call('get', '/support/tickets?limit=50', h.workerA).expect(200);
    const page2 = await h.call('get', '/support/tickets?limit=2&page=2', h.workerA).expect(200);
    expect(new Set([...mine.body.data, ...page2.body.data].map((t) => t.id)).size).toBe(4);
    expect((await h.call('get', '/support/tickets', h.workerB).expect(200)).body.data).toHaveLength(0);
    expect((await h.call('get', '/support/tickets?status=CLOSED', h.workerA).expect(200)).body.data).toHaveLength(0);
    await h.call('get', '/support/tickets?status=WHATEVER', h.workerA).expect(400);
    const target = all.body.data[0].id;
    await h.call('get', `/support/tickets/${target}`, h.workerB).expect(404);
    await h.call('get', `/support/tickets/${target}/messages`, h.workerB).expect(404);
    await h.call('post', `/support/tickets/${target}/messages`, h.workerB).send({ body: 'x', clientRequestId: rid(T) }).expect(404);
    await h.call('post', `/support/tickets/${target}/close`, h.workerB).expect(404);
    await h.call('get', '/support/tickets/not-a-uuid', h.workerA).expect(400);
  });

  it('rate limits ticket creation per requester', async () => {
    for (let i = 0; i < 10; i += 1) await h.call('post', '/support/tickets', h.customer).send(ticketBody(T)).expect(201);
    await h.call('post', '/support/tickets', h.customer).send(ticketBody(T)).expect(429);
  });
});

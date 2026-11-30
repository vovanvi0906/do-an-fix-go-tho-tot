import {
  assertSupportTransition,
  transitionData,
  SUPPORT_TRANSITIONS,
  canRequesterReply,
  canRequesterClose,
  REPLYABLE_STATUSES,
} from './support-ticket-fsm';
import { generateTicketCode } from './support-ticket-code';
import { sanitizeTechnicalContext } from './technical-context';
import {
  messageView,
  requesterTicketView,
  hasUnreadUpdate,
  STAFF_DISPLAY_NAME,
} from './support-presenter';
import { adminWhere } from './admin-ticket-filter';

describe('Support ticket FSM', () => {
  it.each([
    ['OPEN', 'IN_PROGRESS', ''],
    ['IN_PROGRESS', 'RESOLVED', 'Đã hoàn tiền'],
    ['RESOLVED', 'CLOSED', ''],
    ['OPEN', 'CLOSED', 'Trùng yêu cầu'],
    ['RESOLVED', 'IN_PROGRESS', 'Thợ báo chưa xong'],
  ])('allows %s → %s', (from, to, note) => {
    expect(() => assertSupportTransition(from, to, note)).not.toThrow();
  });

  it.each([
    ['OPEN', 'RESOLVED'],
    ['IN_PROGRESS', 'OPEN'],
    ['IN_PROGRESS', 'CLOSED'],
    ['CLOSED', 'OPEN'],
    ['CLOSED', 'IN_PROGRESS'],
    ['RESOLVED', 'OPEN'],
  ])('rejects %s → %s with 409', (from, to) => {
    expect(() => assertSupportTransition(from, to, 'note')).toThrow(
      expect.objectContaining({ status: 409 }),
    );
  });

  it('requires a resolution note for RESOLVED and reasons for close/reopen', () => {
    expect(() =>
      assertSupportTransition('IN_PROGRESS', 'RESOLVED', '  '),
    ).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => assertSupportTransition('OPEN', 'CLOSED')).toThrow(
      expect.objectContaining({ status: 400 }),
    );
    expect(() =>
      assertSupportTransition('RESOLVED', 'IN_PROGRESS', ''),
    ).toThrow(expect.objectContaining({ status: 400 }));
  });

  it('CLOSED is terminal and sets timestamps', () => {
    expect(SUPPORT_TRANSITIONS.CLOSED).toEqual([]);
    const now = new Date('2026-11-30T00:00:00Z');
    expect(
      transitionData('IN_PROGRESS', 'RESOLVED', ' ok ', now),
    ).toMatchObject({
      status: 'RESOLVED',
      resolvedAt: now,
      resolutionNote: 'ok',
    });
    expect(transitionData('RESOLVED', 'CLOSED', '', now)).toMatchObject({
      closedAt: now,
    });
    expect(transitionData('RESOLVED', 'IN_PROGRESS', 'x', now)).toMatchObject({
      resolvedAt: null,
    });
    expect(canRequesterReply('CLOSED')).toBe(false);
    expect(REPLYABLE_STATUSES).toEqual(['OPEN', 'IN_PROGRESS', 'RESOLVED']);
    expect(canRequesterClose('RESOLVED')).toBe(true);
    expect(canRequesterClose('OPEN')).toBe(false);
  });
});

describe('Support helpers', () => {
  it('generates readable unique-looking ticket codes', () => {
    const code = generateTicketCode(new Date('2026-11-30T10:00:00Z'));
    expect(code).toMatch(/^HT261130-[A-HJ-KM-NP-Z2-9]{5}$/);
    expect(
      new Set(Array.from({ length: 200 }, () => generateTicketCode())).size,
    ).toBeGreaterThan(195);
  });

  it('keeps only whitelisted technical fields, only for TECHNICAL', () => {
    const raw = JSON.stringify({
      appVersion: '1.0.0',
      platform: 'android',
      token: 'secret',
      password: 'x',
      screen: 'job',
    });
    expect(sanitizeTechnicalContext('TECHNICAL', raw)).toEqual({
      appVersion: '1.0.0',
      platform: 'android',
      screen: 'job',
    });
    expect(sanitizeTechnicalContext('PAYMENT', raw)).toBeNull();
    expect(sanitizeTechnicalContext('TECHNICAL', '{bad json')).toBeNull();
  });

  it('hides staff identity from requesters and flags unread staff activity', () => {
    const msg = {
      id: 'm',
      body: 'Chào',
      createdAt: new Date(),
      senderId: 'a1',
      senderRole: 'ADMIN',
      sender: { name: 'Admin Thật' },
    };
    expect(messageView(msg, 'w1').sender).toMatchObject({
      displayName: STAFF_DISPLAY_NAME,
      isStaff: true,
      isMine: false,
    });
    expect(messageView(msg, 'a1', true).sender.displayName).toBe('Admin Thật');
    const t1 = new Date('2026-11-30T01:00:00Z');
    const t2 = new Date('2026-11-30T02:00:00Z');
    expect(
      hasUnreadUpdate({ lastStaffActivityAt: t2, requesterReadAt: t1 }),
    ).toBe(true);
    expect(
      hasUnreadUpdate({ lastStaffActivityAt: t1, requesterReadAt: t2 }),
    ).toBe(false);
    const view = requesterTicketView({
      id: 'x',
      status: 'CLOSED',
      order: null,
      technicalContext: { a: 1 },
      clientRequestId: 'c',
    });
    expect(view.canReply).toBe(false);
    expect(view.technicalContext).toBeUndefined();
    expect(view.clientRequestId).toBeUndefined();
  });

  it('builds admin filters without status so stats cover all matching rows', () => {
    const where = adminWhere(
      {
        category: 'PAYMENT',
        status: 'OPEN',
        assignee: 'UNASSIGNED',
        search: 'HT26',
      },
      'admin',
    );
    expect(where.status).toBeUndefined();
    expect(where).toMatchObject({ category: 'PAYMENT', assignedAdminId: null });
    expect(where.OR).toHaveLength(5);
  });
});

import { BadRequestException, ConflictException } from '@nestjs/common';

// OPEN → IN_PROGRESS → RESOLVED → CLOSED, plus OPEN → CLOSED (spam/duplicate)
// and RESOLVED → IN_PROGRESS (admin reopens). CLOSED is terminal.
export const SUPPORT_TRANSITIONS = Object.freeze({
  OPEN: ['IN_PROGRESS', 'CLOSED'],
  IN_PROGRESS: ['RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
});

const NOTE_REQUIRED = Object.freeze({
  'IN_PROGRESS->RESOLVED':
    'Vui lòng nhập nội dung giải quyết trước khi chuyển sang Đã giải quyết',
  'OPEN->CLOSED': 'Vui lòng nhập lý do đóng yêu cầu chưa được xử lý',
  'RESOLVED->IN_PROGRESS': 'Vui lòng nhập lý do mở lại yêu cầu',
});

export function assertSupportTransition(from, to, note) {
  if (!SUPPORT_TRANSITIONS[from]?.includes(to)) {
    throw new ConflictException({
      code: 'SUPPORT_INVALID_TRANSITION',
      message: `Không thể chuyển yêu cầu từ ${from} sang ${to}`,
    });
  }
  const required = NOTE_REQUIRED[`${from}->${to}`];
  if (required && !String(note || '').trim()) {
    throw new BadRequestException({
      code: 'SUPPORT_NOTE_REQUIRED',
      message: required,
    });
  }
}

export function transitionData(from, to, note, now = new Date()) {
  const data = { status: to, lastActivityAt: now, lastStaffActivityAt: now };
  if (to === 'RESOLVED')
    Object.assign(data, { resolvedAt: now, resolutionNote: note.trim() });
  if (to === 'CLOSED') data.closedAt = now;
  if (from === 'RESOLVED' && to === 'IN_PROGRESS')
    Object.assign(data, { resolvedAt: null });
  return data;
}

// Both requester and staff may write while the ticket is not CLOSED.
export const REPLYABLE_STATUSES = Object.freeze([
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
]);
export const canRequesterReply = (status) =>
  REPLYABLE_STATUSES.includes(status);
export const canRequesterClose = (status) => status === 'RESOLVED';

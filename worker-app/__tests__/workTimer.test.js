import { getWorkStart, formatWorkElapsed } from '../src/features/orders/components/WorkTimerSection';

it('uses persisted start ahead of status history', () => {
  expect(getWorkStart({ startedAt: '2026-12-02T07:00:00Z', statusHistory: [
    { status: 'IN_PROGRESS', createdAt: '2026-12-02T08:00:00Z' },
  ] })).toBe(Date.parse('2026-12-02T07:00:00Z'));
});
it('restores older orders from earliest valid start history regardless of ordering', () => {
  expect(getWorkStart({ statusHistory: [
    { status: 'IN_PROGRESS', createdAt: '2026-12-02T08:00:00Z' },
    { status: 'ARRIVED', createdAt: '2026-12-02T06:00:00Z' },
    { status: 'IN_PROGRESS', createdAt: 'invalid' },
    { status: 'IN_PROGRESS', createdAt: '2026-12-02T07:00:00Z' },
  ] })).toBe(Date.parse('2026-12-02T07:00:00Z'));
});
it('does not invent a start time or display negative time', () => {
  expect(getWorkStart({})).toBeNull();
  expect(formatWorkElapsed(null, Date.now())).toBe('—');
  expect(formatWorkElapsed(2000, 1000)).toBe('00:00:00');
  expect(formatWorkElapsed(0, 3661000)).toBe('01:01:01');
});

import { normalizeVietnamese } from '../src/features/support/utils/normalizeVietnamese';
import { searchFaq } from '../src/features/support/utils/searchFaq';
import { FAQ_ITEMS, FEATURED_FAQ_IDS } from '../src/features/support/data';
import { validateTicketForm } from '../src/features/support/utils/validateTicketForm';
import { suggestCategoryForOrder, HELP_TOPICS } from '../src/features/support/constants/categories';

describe('FAQ search (HELP-03/04)', () => {
  it('normalises case and Vietnamese diacritics', () => {
    expect(normalizeVietnamese('  Thu NHẬP   Ròng Đơn ')).toBe('thu nhap rong don');
  });
  it('matches with and without diacritics, any case', () => {
    const withAccents = searchFaq(FAQ_ITEMS, 'Thu nhập ròng').map((f) => f.id);
    const without = searchFaq(FAQ_ITEMS, 'THU NHAP RONG').map((f) => f.id);
    expect(withAccents[0]).toBe('pay-net');
    expect(without).toEqual(withAccents);
  });
  it('searches keywords and filters by topic', () => {
    expect(searchFaq(FAQ_ITEMS, 'faceid', 'FACE').every((f) => f.topic === 'FACE')).toBe(true);
    expect(searchFaq(FAQ_ITEMS, '', 'SAFETY')).toHaveLength(5);
  });
  it('returns an empty list when nothing matches', () => {
    expect(searchFaq(FAQ_ITEMS, 'xyzkhongtontai')).toEqual([]);
  });
});

describe('FAQ content integrity', () => {
  it('has unique ids, six topics and required fields', () => {
    expect(new Set(FAQ_ITEMS.map((f) => f.id)).size).toBe(FAQ_ITEMS.length);
    expect(new Set(FAQ_ITEMS.map((f) => f.topic))).toEqual(new Set(HELP_TOPICS.map((t) => t.topic)));
    FAQ_ITEMS.forEach((f) => {
      expect(f.question.length).toBeGreaterThan(5);
      expect(f.answer.length).toBeGreaterThan(20);
      expect(f.keywords.length).toBeGreaterThan(0);
    });
    FEATURED_FAQ_IDS.forEach((id) => expect(FAQ_ITEMS.some((f) => f.id === id)).toBe(true));
  });
  it('contains no invented hotline, email or fee rate', () => {
    const text = FAQ_ITEMS.map((f) => `${f.question} ${f.answer}`).join(' ');
    expect(text).not.toMatch(/[\w.]+@[\w.]+/);
    const numbers = text.match(/\b\d{3,}\b/g) || [];
    expect(numbers.every((n) => ['113', '114', '115'].includes(n))).toBe(true);
    expect(text).not.toMatch(/\d+\s?%/);
  });
  it('keeps the per-order FaceID policy (no shift check-in)', () => {
    const when = FAQ_ITEMS.find((f) => f.id === 'face-when').answer;
    expect(when).toMatch(/riêng cho từng đơn/);
    expect(when).toMatch(/Không có check-in khuôn mặt đầu ca/);
  });
});

describe('ticket form validation (HELP-08)', () => {
  const ok = { category: 'PAYMENT', subject: 'Chưa nhận thu nhập', description: 'Đơn hôm qua chưa ghi nhận thu nhập.' };
  it('accepts a valid form', () => expect(validateTicketForm(ok)).toEqual({}));
  it('rejects missing subject, description and category', () => {
    expect(validateTicketForm({ ...ok, subject: '  ' }).subject).toBeTruthy();
    expect(validateTicketForm({ ...ok, description: '' }).description).toBeTruthy();
    expect(validateTicketForm({ ...ok, category: 'NOPE' }).category).toBeTruthy();
    expect(validateTicketForm({ ...ok, description: 'x'.repeat(2001) }).description).toBeTruthy();
  });
  it('suggests a category from order status', () => {
    expect(suggestCategoryForOrder('DISPUTED')).toBe('DISPUTE');
    expect(suggestCategoryForOrder('AWAITING_PAYMENT')).toBe('PAYMENT');
    expect(suggestCategoryForOrder('ARRIVED')).toBe('FACE_VERIFICATION');
    expect(suggestCategoryForOrder('MATCHED')).toBe('ORDER');
  });
});

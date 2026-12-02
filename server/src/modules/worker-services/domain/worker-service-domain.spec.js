import {
  displayStatus,
  summarize,
  workerServiceView,
} from './worker-service-presenter';
import { eligibleWorkerServiceWhere, isServiceOffered } from './eligibility';
import { assertReviewable } from './review-rules';

const offered = {
  isActive: true,
  targetId: 't',
  category: { isActive: true },
  target: { isActive: true },
};
const row = (over = {}) => ({
  id: 'ws',
  serviceId: 's',
  approvalStatus: 'APPROVED',
  isAvailable: true,
  version: 2,
  service: offered,
  worker: { approvalStatus: 'APPROVED' },
  ...over,
});

describe('worker service display status', () => {
  it.each([
    [{ approvalStatus: 'PENDING' }, 'PENDING'],
    [{ approvalStatus: 'REJECTED' }, 'REJECTED'],
    [{}, 'ACTIVE'],
    [{ isAvailable: false }, 'INACTIVE'],
    [{ service: { ...offered, isActive: false } }, 'DISABLED'],
    [{ service: { ...offered, category: { isActive: false } } }, 'DISABLED'],
    [{ service: { ...offered, target: { isActive: false } } }, 'DISABLED'],
  ])('%j → %s', (over, status) =>
    expect(displayStatus(row(over))).toBe(status),
  );

  it('exposes only backend-allowed actions', () => {
    expect(workerServiceView(row()).actions).toEqual({
      deactivate: true,
      reactivate: false,
      resubmit: false,
    });
    expect(
      workerServiceView(row({ isAvailable: false })).actions.reactivate,
    ).toBe(true);
    expect(
      workerServiceView(row({ isAvailable: false }), false).actions.reactivate,
    ).toBe(false);
    expect(
      workerServiceView(row({ approvalStatus: 'REJECTED' })).actions.resubmit,
    ).toBe(true);
    expect(
      workerServiceView(row({ approvalStatus: 'PENDING' })).actions,
    ).toEqual({ deactivate: false, reactivate: false, resubmit: false });
  });

  it('never counts PENDING/REJECTED as active', () => {
    const views = [
      row(),
      row({ approvalStatus: 'PENDING' }),
      row({ approvalStatus: 'REJECTED' }),
      row({ isAvailable: false }),
    ].map((r) => workerServiceView(r));
    expect(summarize(views)).toEqual({
      ACTIVE: 1,
      PENDING: 1,
      REJECTED: 1,
      INACTIVE: 1,
      DISABLED: 0,
    });
  });
});

describe('dispatch eligibility', () => {
  it('requires APPROVED + available + offered + the order service', () => {
    expect(
      eligibleWorkerServiceWhere('w', { serviceId: 'svc', categoryId: 'cat' }),
    ).toMatchObject({
      workerId: 'w',
      approvalStatus: 'APPROVED',
      isAvailable: true,
      service: { id: 'svc', isActive: true },
    });
    expect(
      eligibleWorkerServiceWhere('w', { serviceId: null, categoryId: 'cat' })
        .service.categoryId,
    ).toBe('cat');
    expect(
      isServiceOffered({
        isActive: true,
        targetId: null,
        category: { isActive: true },
      }),
    ).toBe(true);
  });
});

describe('review rules', () => {
  it('treats a replay of the same decision as a no-op and blocks other transitions', () => {
    expect(
      assertReviewable(row({ approvalStatus: 'APPROVED' }), 'APPROVED'),
    ).toBe(true);
    expect(() =>
      assertReviewable(row({ approvalStatus: 'REJECTED' }), 'APPROVED'),
    ).toThrow(expect.objectContaining({ status: 409 }));
    expect(() =>
      assertReviewable(row({ approvalStatus: 'PENDING' }), 'APPROVED', 1),
    ).toThrow(expect.objectContaining({ status: 409 }));
    expect(() =>
      assertReviewable(
        row({
          approvalStatus: 'PENDING',
          worker: { approvalStatus: 'PENDING' },
        }),
        'APPROVED',
      ),
    ).toThrow(/hồ sơ/);
    expect(() =>
      assertReviewable(
        row({
          approvalStatus: 'PENDING',
          service: { ...offered, isActive: false },
        }),
        'APPROVED',
      ),
    ).toThrow(/ngừng cung cấp/);
    expect(
      assertReviewable(
        row({
          approvalStatus: 'PENDING',
          service: { ...offered, isActive: false },
        }),
        'REJECTED',
      ),
    ).toBe(false);
  });

  it('includes live DB basePrice (including 0), maxPrice, and unit in workerServiceView', () => {
    const priced = workerServiceView(
      row({
        service: { ...offered, name: 'Khảo sát', basePrice: 0, maxPrice: 500000, unit: 'lần' },
      }),
    );
    expect(priced.basePrice).toBe(0);
    expect(priced.maxPrice).toBe(500000);
    expect(priced.unit).toBe('lần');

    const unpriced = workerServiceView(
      row({
        service: { ...offered, name: 'Báo giá', basePrice: null, maxPrice: null, unit: null },
      }),
    );
    expect(unpriced.basePrice).toBeNull();
    expect(unpriced.maxPrice).toBeNull();
    expect(unpriced.unit).toBeNull();
  });
});

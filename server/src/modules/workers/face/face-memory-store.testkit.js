// Test-only in-memory Prisma subset for FaceCoreService. Synthetic data only.
import { FaceCoreService } from './face-core.service';

const ops = {
  gt: (a, b) => a > b,
  lte: (a, b) => a <= b,
  in: (a, b) => b.includes(a),
};
const isOp = (v) =>
  v &&
  typeof v === 'object' &&
  !(v instanceof Date) &&
  Object.keys(v).every((k) => k in ops);
function matches(row, where = {}) {
  return Object.entries(where).every(([key, value]) => {
    if (key === 'workerId_requestKey')
      return (
        row.workerId === value.workerId && row.requestKey === value.requestKey
      );
    if (isOp(value))
      return Object.entries(value).every(([op, arg]) => ops[op](row[key], arg));
    return (row[key] ?? null) === (value ?? null);
  });
}
function applyData(row, data) {
  for (const [key, value] of Object.entries(data)) {
    row[key] =
      value && typeof value === 'object' && 'increment' in value
        ? (row[key] || 0) + value.increment
        : value;
  }
  return row;
}
function table(rows, defaults = () => ({})) {
  const find = (where) => rows.find((r) => matches(r, where)) || null;
  return {
    rows,
    findUnique: async ({ where }) => find(where),
    findFirst: async ({ where }) => find(where),
    count: async ({ where }) => rows.filter((r) => matches(r, where)).length,
    aggregate: async ({ where }) => ({
      _sum: {
        attempts: rows
          .filter((r) => matches(r, where))
          .reduce((n, r) => n + (r.attempts || 0), 0),
      },
    }),
    create: async ({ data }) => {
      const row = { id: `row-${rows.length + 1}`, ...defaults(), ...data };
      rows.push(row);
      return row;
    },
    update: async ({ where, data }) => applyData(find(where), data),
    updateMany: async ({ where, data }) => {
      const hit = rows.filter((r) => matches(r, where));
      hit.forEach((r) => applyData(r, data));
      return { count: hit.length };
    },
    upsert: async ({ where, create }) =>
      find(where) || table(rows, defaults).create({ data: create }),
  };
}

export const CAPS = Object.freeze({
  identityModelReady: true,
  modelVersion: 'model-v1',
  padEvaluated: true,
  padModelVersion: 'pad-v1',
});
export const OPTIONS = Object.freeze({
  enabled: true,
  captureApproved: true,
  consentVersion: 'v1',
  keys: { k: Buffer.alloc(32, 7) },
  currentKeyId: 'k',
  nonceKey: Buffer.alloc(32, 9),
  sessionMs: 120000,
  dailyMs: 28800000,
  orderMs: 300000,
  attempts: 3,
  windowAttempts: 5,
  windowMs: 900000,
  timeoutMs: 200,
  threshold: 0.6,
});
export const PHOTO = 'data:image/jpeg;base64,AAAA';

export function faceWorld({
  caps = CAPS,
  options = {},
  approval = 'APPROVED',
} = {}) {
  const now = () => new Date();
  const users = [
    { id: 'u1', role: 'WORKER', status: 'ACTIVE' },
    { id: 'u2', role: 'WORKER', status: 'ACTIVE' },
  ];
  const profiles = [
    { id: 'w1', userId: 'u1', approvalStatus: approval, isOnline: true },
    { id: 'w2', userId: 'u2', approvalStatus: 'APPROVED', isOnline: true },
  ];
  const states = [
    {
      workerId: 'w1',
      epoch: 0,
      lastVersion: 0,
      consentVersion: 'v1',
      consentedAt: now(),
      withdrawnAt: null,
    },
    {
      workerId: 'w2',
      epoch: 0,
      lastVersion: 0,
      consentVersion: 'v1',
      consentedAt: now(),
      withdrawnAt: null,
    },
  ];
  const orders = [
    { id: 'o1', workerId: 'w1', status: 'ARRIVED' },
    { id: 'o2', workerId: 'w1', status: 'ARRIVED' },
    { id: 'o3', workerId: 'w2', status: 'ARRIVED' },
  ];
  const withUser = (p) =>
    p && { ...p, user: users.find((u) => u.id === p.userId) };
  const workerProfile = table(profiles);
  const tx = {
    $queryRaw: async () => [{ now: now() }],
    user: {
      findUnique: async ({ where }) => {
        const u = users.find((x) => x.id === where.id);
        return (
          u && {
            ...u,
            workerProfile: profiles.find((p) => p.userId === u.id) || null,
          }
        );
      },
    },
    workerProfile: {
      ...workerProfile,
      findUnique: async ({ where }) =>
        withUser(profiles.find((p) => matches(p, where))),
    },
    biometricState: table(states),
    biometricTemplate: table([], () => ({ revokedAt: null, deletedAt: null })),
    biometricSession: table([], () => ({
      state: 'PENDING',
      attempts: 0,
      consumedAt: null,
    })),
    biometricProof: table([], () => ({ revokedAt: null, consumedAt: null })),
    biometricReview: table([]),
    biometricAudit: table([]),
    order: table(orders),
  };
  const prisma = { ...tx, $transaction: (fn) => fn(tx) };
  const gateway = {
    capabilities: jest.fn(async () => caps),
    enroll: jest.fn(async (input) => ({
      workerId: input.workerId,
      sessionId: input.sessionId,
      modelVersion: input.modelVersion,
      templateVersion: input.templateVersion,
      qualityDecision: 'PASS',
      padDecision: 'PASS',
      padModelVersion: 'pad-v1',
      verificationMethod: 'yunet_sface_embedding',
      embedding: Array(128).fill(0.125),
    })),
    verify: jest.fn(async (input) => ({
      workerId: input.workerId,
      sessionId: input.sessionId,
      modelVersion: input.modelVersion,
      templateVersion: input.templateVersion,
      qualityDecision: 'PASS',
      padDecision: 'PASS',
      padModelVersion: 'pad-v1',
      verificationMethod: 'yunet_sface_cosine',
      identityDecision: 'MATCH',
      identityScore: 0.9,
    })),
  };
  const core = new FaceCoreService(prisma, gateway, { ...OPTIONS, ...options });
  let keySeq = 0;
  const key = () => `request-${++keySeq}`;
  const session = (userId, purpose, orderId) =>
    core.createSession(userId, {
      purpose,
      requestKey: key(),
      ...(orderId ? { orderId } : {}),
    });
  const run = async (userId, purpose, orderId) => {
    const s = await session(userId, purpose, orderId);
    return core.submit(userId, s.id, { nonce: s.nonce, photo: PHOTO });
  };
  return { core, tx, gateway, profiles, states, orders, session, run };
}

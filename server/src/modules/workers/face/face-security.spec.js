// FaceID fail-closed regression suite (restores policy removed in 21fc72b). Synthetic data only.
import { faceWorld, CAPS, PHOTO } from './face-memory-store.testkit';

const enrolled = async (w = faceWorld()) => {
  await w.run('u1', 'ENROLLMENT');
  return w;
};
const noBiometricSideEffects = (w) => {
  expect(w.tx.biometricTemplate.rows).toHaveLength(0);
  expect(w.tx.biometricProof.rows).toHaveLength(0);
};

describe('readiness fails closed before any capture or AI call', () => {
  it.each([
    [
      'PAD not evaluated',
      { caps: { ...CAPS, padEvaluated: false } },
      'PAD_NOT_EVALUATED',
    ],
    [
      'PAD model version missing',
      { caps: { ...CAPS, padModelVersion: null } },
      'PAD_NOT_EVALUATED',
    ],
    [
      'experimental PAD without opt-in',
      { caps: { ...CAPS, padEvaluated: false, padExperimentalReady: true } },
      'PAD_NOT_EVALUATED',
    ],
    [
      'identity model not ready',
      { caps: { ...CAPS, identityModelReady: false } },
      'IDENTITY_MODEL_NOT_READY',
    ],
    [
      'encryption key missing',
      { options: { keys: {} } },
      'FACE_KEYS_NOT_CONFIGURED',
    ],
    [
      'encryption key wrong length',
      { options: { keys: { k: Buffer.alloc(16) } } },
      'FACE_KEYS_NOT_CONFIGURED',
    ],
    [
      'nonce key missing',
      { options: { nonceKey: Buffer.alloc(0) } },
      'FACE_KEYS_NOT_CONFIGURED',
    ],
    [
      'capture policy not approved',
      { options: { captureApproved: false } },
      'BIOMETRIC_DATA_POLICY_NOT_APPROVED',
    ],
  ])('%s', async (_, setup, code) => {
    const w = faceWorld(setup);
    const status = await w.core.status('u1');
    expect(status.blockers).toContain(code);
    expect(status.canEnroll).toBe(false);
    await expect(w.session('u1', 'ENROLLMENT')).rejects.toThrow(code);
    expect(w.tx.biometricSession.rows).toHaveLength(0);
    expect(w.gateway.enroll).not.toHaveBeenCalled();
    noBiometricSideEffects(w);
  });

  it('capture guard rejects an existing session once readiness is lost (before multipart upload)', async () => {
    const w = faceWorld();
    const s = await w.session('u1', 'ENROLLMENT');
    w.gateway.capabilities.mockResolvedValue({ ...CAPS, padEvaluated: false });
    await expect(w.core.authorizeCapture('u1', s.id)).rejects.toThrow(
      'PAD_NOT_EVALUATED',
    );
    await expect(
      w.core.submit('u1', s.id, { nonce: s.nonce, photo: PHOTO }),
    ).rejects.toThrow('PAD_NOT_EVALUATED');
    expect(w.gateway.enroll).not.toHaveBeenCalled();
  });

  it('AI capability outage is reported as blocked, never as ready or not enrolled', async () => {
    const w = await enrolled();
    w.gateway.capabilities.mockRejectedValue(new Error('down'));
    const status = await w.core.status('u1');
    expect(status.enrollmentStatus).toBe('ENROLLED');
    expect(status).toMatchObject({
      canEnroll: false,
      canVerifyDaily: false,
      canVerifyOrder: false,
    });
    expect(status.blockers).toEqual(
      expect.arrayContaining(['PAD_NOT_EVALUATED', 'IDENTITY_MODEL_NOT_READY']),
    );
  });
});

describe('AI inference errors never auto-verify', () => {
  it.each([
    [
      'transport error',
      (g) => g.verify.mockRejectedValue(new Error('ECONNRESET')),
    ],
    [
      'timeout',
      (g) => g.verify.mockImplementation(() => new Promise(() => {})),
    ],
    [
      'PAD rejection',
      (g) =>
        g.verify.mockImplementation(async (i) => ({
          ...(await g.enroll(i)),
          padDecision: 'FAIL',
        })),
    ],
    [
      'identity below threshold',
      (g) =>
        g.verify.mockImplementation(async (i) => ({
          ...(await faceWorld().gateway.verify(i)),
          identityScore: 0.2,
        })),
    ],
    [
      'NON_MATCH',
      (g) =>
        g.verify.mockImplementation(async (i) => ({
          ...(await faceWorld().gateway.verify(i)),
          identityDecision: 'NON_MATCH',
        })),
    ],
    [
      'evidence for another worker',
      (g) =>
        g.verify.mockImplementation(async (i) => ({
          ...(await faceWorld().gateway.verify(i)),
          workerId: 'w2',
        })),
    ],
  ])('%s → no proof, session stays retryable', async (_, breakIt) => {
    const w = await enrolled();
    breakIt(w.gateway);
    await expect(w.run('u1', 'ORDER', 'o1')).rejects.toThrow();
    expect(w.tx.biometricProof.rows).toHaveLength(0);
    const session = w.tx.biometricSession.rows.find(
      (s) => s.purpose === 'ORDER',
    );
    expect(session).toMatchObject({
      state: 'PENDING',
      errorCode: 'INFERENCE_REJECTED',
    });
    expect(w.tx.biometricAudit.rows.map((a) => a.action)).toContain(
      'INFERENCE_REJECTED',
    );
    await expect(w.core.requireOrderProof(w.tx, 'w1', 'o1')).rejects.toThrow(
      'ORDER_FACE_PROOF_REQUIRED',
    );
  });

  it('enrollment PAD rejection stores no template', async () => {
    const w = faceWorld();
    w.gateway.enroll.mockImplementation(async (i) => ({
      ...(await faceWorld().gateway.enroll(i)),
      padDecision: 'FAIL',
    }));
    await expect(w.run('u1', 'ENROLLMENT')).rejects.toThrow(
      'FACE_PAD_REJECTED',
    );
    noBiometricSideEffects(w);
  });
});

describe('ownership, scope and direct API bypass', () => {
  it("cannot use or capture into another worker's session", async () => {
    const w = await enrolled();
    const s = await w.session('u1', 'ORDER', 'o1');
    await expect(w.core.authorizeCapture('u2', s.id)).rejects.toThrow(
      'SESSION_ACCESS_DENIED',
    );
    await expect(
      w.core.submit('u2', s.id, { nonce: s.nonce, photo: PHOTO }),
    ).rejects.toThrow('SESSION_ACCESS_DENIED');
  });

  it("cannot read status or open an ORDER session for another worker's order", async () => {
    const w = await enrolled();
    await expect(w.core.status('u1', 'o3')).rejects.toThrow(
      'ORDER_ACCESS_DENIED',
    );
    await expect(w.session('u1', 'ORDER', 'o3')).rejects.toThrow(
      'ORDER_ACCESS_DENIED',
    );
  });

  it('a forged or replayed nonce is rejected before inference', async () => {
    const w = await enrolled();
    const s = await w.session('u1', 'ORDER', 'o1');
    await expect(
      w.core.submit('u1', s.id, { nonce: 'forged-nonce', photo: PHOTO }),
    ).rejects.toThrow('INVALID_NONCE');
    expect(w.gateway.verify).not.toHaveBeenCalled();
  });

  it('starting work without a proof is refused (no client flag can mark the worker verified)', async () => {
    const w = await enrolled();
    await expect(w.core.consumeOrder(w.tx, 'w1', 'o1', 'u1')).rejects.toThrow(
      'ORDER_FACE_PROOF_REQUIRED',
    );
  });

  it('a proof for one order cannot be used for another order', async () => {
    const w = await enrolled();
    await expect(w.run('u1', 'ORDER', 'o1')).resolves.toMatchObject({
      verified: true,
    });
    await expect(w.core.consumeOrder(w.tx, 'w1', 'o2', 'u1')).rejects.toThrow(
      'ORDER_FACE_PROOF_REQUIRED',
    );
    w.orders.find((o) => o.id === 'o1').workerId = 'w2';
    await expect(w.core.consumeOrder(w.tx, 'w1', 'o1', 'u1')).rejects.toThrow(
      'ORDER_ACCESS_DENIED',
    );
  });

  it('a proof is single use', async () => {
    const w = await enrolled();
    await w.run('u1', 'ORDER', 'o1');
    await expect(
      w.core.consumeOrder(w.tx, 'w1', 'o1', 'u1'),
    ).resolves.toMatchObject({ orderId: 'o1' });
    await expect(w.core.consumeOrder(w.tx, 'w1', 'o1', 'u1')).rejects.toThrow(
      'ORDER_FACE_PROOF_REQUIRED',
    );
  });

  it('an existing template is never replaced by a new enrollment', async () => {
    const w = await enrolled();
    await expect(w.session('u1', 'ENROLLMENT')).rejects.toThrow(
      'TEMPLATE_ALREADY_ENROLLED',
    );
    expect(w.tx.biometricTemplate.rows).toHaveLength(1);
  });
});

describe('enrollment policy and order policy differ', () => {
  it('enrollment requires an approved professional profile', async () => {
    const w = faceWorld({ approval: 'PENDING' });
    expect((await w.core.status('u1')).blockers).toContain(
      'WORKER_APPROVAL_REQUIRED',
    );
    await expect(w.session('u1', 'ENROLLMENT')).rejects.toThrow(
      'WORKER_APPROVAL_REQUIRED',
    );
  });

  it('enrollment needs no order; order verification needs a template and ARRIVED', async () => {
    const w = faceWorld();
    await expect(w.session('u1', 'ENROLLMENT', 'o1')).rejects.toThrow(
      'ORDER_SCOPE_INVALID',
    );
    await expect(w.session('u1', 'ORDER', 'o1')).rejects.toThrow(
      'TRUSTED_TEMPLATE_REQUIRED',
    );
    await w.run('u1', 'ENROLLMENT');
    w.orders.find((o) => o.id === 'o1').status = 'WORKER_EN_ROUTE';
    expect((await w.core.status('u1', 'o1')).canVerifyOrder).toBe(false);
    await expect(w.session('u1', 'ORDER', 'o1')).rejects.toThrow(
      'FACE_STAGE_NOT_ALLOWED',
    );
  });

  it('a worker de-approved after enrollment can no longer get order proofs', async () => {
    const w = await enrolled();
    w.profiles[0].approvalStatus = 'SUSPENDED';
    await expect(w.session('u1', 'ORDER', 'o1')).rejects.toThrow(
      'WORKER_APPROVAL_REQUIRED',
    );
  });

  it('identity model change blocks verification until re-enrollment', async () => {
    const w = await enrolled();
    w.gateway.capabilities.mockResolvedValue({
      ...CAPS,
      modelVersion: 'model-v2',
    });
    const status = await w.core.status('u1', 'o1');
    expect(status.blockers).toContain('TEMPLATE_MODEL_CHANGED');
    expect(status.canVerifyOrder).toBe(false);
    await expect(w.session('u1', 'ORDER', 'o1')).rejects.toThrow(
      'TRUSTED_TEMPLATE_REQUIRED',
    );
  });
});

describe('successful business flow', () => {
  it('enrolls once (encrypted, no raw embedding) then issues an order-scoped proof consumed at start', async () => {
    const w = faceWorld();
    await expect(w.run('u1', 'ENROLLMENT')).resolves.toMatchObject({
      enrolled: true,
    });
    const [template] = w.tx.biometricTemplate.rows;
    expect(template.encrypted).toEqual(
      expect.objectContaining({ ciphertext: expect.any(String) }),
    );
    expect(JSON.stringify(template)).not.toContain('0.125');
    expect(await w.core.status('u1', 'o1')).toMatchObject({
      enrollmentStatus: 'ENROLLED',
      canVerifyOrder: true,
      blockers: [],
    });
    expect(w.gateway.verify).not.toHaveBeenCalled();

    const result = await w.run('u1', 'ORDER', 'o1');
    expect(result).toMatchObject({
      verified: true,
      proof: { purpose: 'ORDER', orderId: 'o1' },
    });
    expect(w.gateway.verify.mock.calls[0][0].templateEmbedding).toHaveLength(
      128,
    );
    await expect(
      w.core.consumeOrder(w.tx, 'w1', 'o1', 'u1'),
    ).resolves.toMatchObject({ orderId: 'o1' });
    expect(w.tx.biometricAudit.rows.map((a) => a.action)).toEqual(
      expect.arrayContaining([
        'ENROLLED',
        'PROOF_ISSUED',
        'ORDER_PROOF_CONSUMED',
      ]),
    );
    expect(JSON.stringify(w.tx.biometricAudit.rows)).not.toContain('base64');
  });

  it('experimental PAD works only with explicit non-production opt-in', async () => {
    const caps = { ...CAPS, padEvaluated: false, padExperimentalReady: true };
    await expect(faceWorld({ caps }).run('u1', 'ENROLLMENT')).rejects.toThrow(
      'PAD_NOT_EVALUATED',
    );
    await expect(
      faceWorld({ caps, options: { experimentalPad: true } }).run(
        'u1',
        'ENROLLMENT',
      ),
    ).resolves.toMatchObject({ enrolled: true });
  });
});

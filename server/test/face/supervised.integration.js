// Real disposable PostgreSQL and Nest services; synthetic gateway evidence ONLY.
// These are authority/transaction tests, never face/PAD accuracy measurements.
import { PrismaClient, Prisma } from '@prisma/client';
import { randomBytes, randomUUID } from 'crypto';
import { SupervisedFaceCoreService, SUPERVISION_WINDOW_MS } from '../../src/modules/workers/face/supervised-face-core.service';
import { REMOTE_REVIEW_MS } from '../../src/modules/workers/face/enrollment-evidence-crypto';
import { FaceCoreService } from '../../src/modules/workers/face/face-core.service';
import { faceCoreConfig } from '../../src/modules/workers/face/face-core.config';
import { OrderWorkflowService } from '../../src/modules/orders/order-workflow.service';
import { WorkersService } from '../../src/modules/workers/workers.service';
import { FaceCoreController, FaceReviewController } from '../../src/modules/workers/face/face-core.controller';
import { FaceReadyGuard } from '../../src/modules/workers/face/face-ready.guard';
import { FaceCoreModule } from '../../src/modules/workers/face/face-core.module';

const url = process.env.FACE_TEST_DATABASE_URL;
if (!url) throw new Error('Owned disposable DB required; no DATABASE_URL fallback');
const parsed = new URL(url);
if (parsed.hostname !== '127.0.0.1' || parsed.pathname !== '/fixgo_face_test' || !parsed.port)
  throw new Error('Disposable DB required');
const db = new PrismaClient({ datasources: { db: { url } } });
const jpeg = Buffer.from([255,216, ...Buffer.from('synthetic-image-only'),255,217]);
const photo = `data:image/jpeg;base64,${jpeg.toString('base64')}`;
const vector = Array(128).fill(.125);
let core, gateway, options, admin, worker, user, order, customer;

function evidence(input, enrollment = false) {
  return { workerId: input.workerId, sessionId: input.sessionId, modelVersion: input.modelVersion,
    templateVersion: input.templateVersion, qualityDecision: 'PASS', padDecision: 'PASS', padModelVersion: 'synthetic-pad',
    verificationMethod: enrollment ? 'yunet_sface_embedding' : 'yunet_sface_cosine',
    ...(enrollment ? { embedding: vector } : { identityDecision: 'MATCH', identityScore: .9 }) };
}
async function session(purpose, orderId = order.id) {
  return core.createSession(user.id, { purpose, requestKey: randomUUID(), ...(purpose === 'ORDER' ? { orderId } : {}) });
}
async function submit(s, capture = photo) { return core.submit(user.id, s.id, { nonce: s.nonce, photo: capture, ...(s.purpose === 'ENROLLMENT' ? { identityDocument: photo, evidenceConsent: true } : {}) }); }
async function candidate() { const s = await session('ENROLLMENT'); await submit(s); return s; }
async function approvalBody() {
  const { request } = await core.adminReviewRequest(admin.id, worker.id);
  await core.adminReviewImages(admin.id, worker.id, request.id);
  return { requestId: request.id, kind: request.kind, reviewedIdentity: true, reviewedImages: true,
    evidenceReference: 'synthetic:supervision', evidenceDigest: request.evidenceDigest,
    reason: 'synthetic supervised test only', expiresAt: request.expiresAt.toISOString() };
}
async function approve() { return core.review(admin.id, worker.id, await approvalBody()); }
async function trusted() { await candidate(); return approve(); }
async function issue() { return submit(await session('ORDER')); }

beforeAll(async () => {
  await db.$connect();
  expect((await db.$queryRaw`SELECT current_database() AS name`)[0].name).toBe('fixgo_face_test');
});
afterAll(async () => db.$disconnect());
beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE biometric_audits, biometric_proofs, biometric_sessions, biometric_templates, biometric_reviews, biometric_states, users, service_categories CASCADE');
  admin = await db.user.create({ data: { role: 'ADMIN' } });
  customer = await db.user.create({ data: { role: 'CUSTOMER' } });
  user = await db.user.create({ data: { role: 'WORKER' } });
  worker = await db.workerProfile.create({ data: { userId: user.id, approvalStatus: 'APPROVED', isOnline: true } });
  const category = await db.serviceCategory.create({ data: { name: 'Synthetic category' } });
  order = await db.order.create({ data: { workerId: worker.id, customerId: customer.id, categoryId: category.id,
    status: 'ARRIVED', addressText: 'Synthetic fixture', lat: 10, lng: 106, estimatedPrice: 100000 } });
  await db.orderStatusHistory.create({ data: { orderId: order.id, status: 'ARRIVED', createdAt: new Date(Date.now()-1000) } });
  await db.orderImage.create({ data: { orderId: order.id, type: 'BEFORE', url: 'https://synthetic.invalid/before' } });
  options = { ...faceCoreConfig(), enabled: true, captureApproved: true, experimentalPad: false,
    keys: { k1: randomBytes(32) }, currentKeyId: 'k1', nonceKey: randomBytes(32), timeoutMs: 1000 };
  gateway = { capabilities: jest.fn(async () => ({ identityModelReady: true, modelVersion: 'synthetic-model', padEvaluated: true, padModelVersion: 'synthetic-pad' })),
    enroll: jest.fn(async input => evidence(input, true)), verify: jest.fn(async input => evidence(input)) };
  core = new SupervisedFaceCoreService(db, gateway, options);
  await core.consent(user.id, options.consentVersion);
});

test('runtime FaceCore DI token selects supervised policy, not the legacy base issuer', () => {
  const { MODULE_METADATA } = require('@nestjs/common/constants');
  const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, FaceCoreModule);
  expect(providers.find(p => p.provide === FaceCoreService).useClass).toBe(SupervisedFaceCoreService);
});
test('enrollment saves encrypted pending candidate and cannot verify or overwrite before review', async () => {
  const s = await session('ENROLLMENT');
  expect(await submit(s)).toMatchObject({ enrolled: true, verified: false, trusted: false, pendingIdentityReview: true });
  expect((await db.biometricTemplate.findFirst()).encrypted.ciphertext).toBeDefined();
  expect(await core.status(user.id, order.id)).toMatchObject({ enrollmentStatus: 'PENDING_IDENTITY_REVIEW', canEnroll: false, canVerifyOrder: false, canUseOrderProof: false });
  await expect(session('ORDER')).rejects.toThrow('TRUSTED_TEMPLATE_REQUIRED');
  await expect(session('ENROLLMENT')).rejects.toThrow('TEMPLATE_ALREADY_ENROLLED');
  expect((await submit(s)).pendingIdentityReview).toBe(true);
  expect(await db.biometricProof.count()).toBe(0);
});
test('supervised approval trusts exactly the captured candidate; later orders require no further admin review', async () => {
  await trusted();
  expect(await core.status(user.id, order.id)).toMatchObject({ enrollmentStatus: 'ENROLLED', trusted: true, canVerifyOrder: true });
  expect((await issue()).verified).toBe(true);
  expect((await issue()).verified).toBe(true);
  expect(await db.biometricReview.count()).toBe(1);
  expect(await core.adminReviewRequest(admin.id, worker.id)).toEqual({ request: null });
});
test.each(['requestId','evidenceDigest','kind'])('approval cannot retarget capture binding %s', async field => {
  await candidate(); const body = await approvalBody();
  body[field] = field === 'requestId' ? randomUUID() : field === 'kind' ? 'REENROLLMENT' : 'b'.repeat(64);
  await expect(core.review(admin.id, worker.id, body)).rejects.toThrow('SUPERVISED_CAPTURE_BINDING_MISMATCH');
  expect(await db.biometricReview.count()).toBe(0);
  expect((await db.biometricTemplate.findFirst()).reviewId).toBeNull();
});
test('worker and blocked admin cannot approve identity', async () => {
  await candidate(); const body = await approvalBody();
  await expect(core.review(user.id, worker.id, body)).rejects.toThrow('ACTIVE_ADMIN_REQUIRED');
  await db.user.update({ where: { id: admin.id }, data: { status: 'BLOCKED' } });
  await expect(core.review(admin.id, worker.id, body)).rejects.toThrow('ACTIVE_ADMIN_REQUIRED');
});
test('approval is single attachment and concurrent approvals cannot create two authorities', async () => {
  await candidate(); const body = await approvalBody();
  const results = await Promise.allSettled([core.review(admin.id, worker.id, body),core.review(admin.id,worker.id,body)]);
  expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
  expect(await db.biometricReview.count()).toBe(1);
  await expect(db.biometricTemplate.updateMany({ data: { reviewId: null } })).rejects.toThrow('SUPERVISED_TEMPLATE_ATTACHMENT_INVALID');
});
test('DB rejects attaching an unrelated document digest to a captured candidate', async () => {
  await candidate(); const t=await db.biometricTemplate.findFirst();
  const r=await db.biometricReview.create({data:{workerId:worker.id,reviewerId:admin.id,kind:'ENROLLMENT',epoch:0,evidenceReference:'supervised:synthetic',evidenceDigest:'a'.repeat(64),reason:'synthetic',approvedAt:new Date(),expiresAt:new Date(Date.now()+60000)}});
  await expect(db.biometricTemplate.update({where:{id:t.id},data:{reviewId:r.id}})).rejects.toThrow('SUPERVISED_TEMPLATE_ATTACHMENT_INVALID');
});
test('DB defense also prevents the legacy unsupervised issuer from inserting proof', async () => {
  await candidate();
  const legacy = new FaceCoreService(db,gateway,options);
  const s=await legacy.createSession(user.id,{purpose:'ORDER',orderId:order.id,requestKey:randomUUID()});
  await expect(legacy.submit(user.id,s.id,{nonce:s.nonce,photo})).rejects.toThrow('FACE_EVIDENCE_REJECTED');
  expect(await db.biometricProof.count()).toBe(0);
});
test('supervision expires for initial capture, not for every subsequent order', async () => {
  await trusted();
  // No review renewal check on ordinary verification. The attachment was checked
  // at approval; the field expiry is an attachment deadline, not a Daily gate.
  await db.biometricReview.updateMany({data:{expiresAt:new Date(Date.now()-1)}});
  expect((await issue()).verified).toBe(true);
});
test('stale initial capture requires a new supervised enrollment instead of late approval',async()=>{
  await candidate();const body=await approvalBody();
  jest.spyOn(core,'now').mockResolvedValue(new Date(Date.now()+REMOTE_REVIEW_MS+1000));
  expect((await core.adminReviewRequest(admin.id,worker.id)).request.canApprove).toBe(false);
  await expect(core.review(admin.id,worker.id,body)).rejects.toThrow('REMOTE_REVIEW_EVIDENCE_REQUIRED');
  expect(await db.biometricReview.count()).toBe(0);
});
test('approval audit failure rolls back review creation and trust attachment atomically',async()=>{
  await candidate();const body=await approvalBody();
  jest.spyOn(core,'audit').mockRejectedValue(new Error('synthetic audit failure'));
  await expect(core.review(admin.id,worker.id,body)).rejects.toThrow('synthetic audit failure');
  expect(await db.biometricReview.count()).toBe(0);
  expect((await db.biometricTemplate.findFirst()).reviewId).toBeNull();
});
test('approval racing with withdrawal cannot leave a usable template',async()=>{
  await candidate();const body=await approvalBody();
  await Promise.allSettled([core.review(admin.id,worker.id,body),core.withdraw(user.id)]);
  expect((await db.biometricTemplate.findFirst()).encrypted).toBeNull();
  expect((await core.status(user.id)).trusted).toBe(false);
  await expect(session('ORDER')).rejects.toThrow('CONSENT_REQUIRED');
});
test('revoked professional approval cannot be replaced by a face review',async()=>{
  await candidate();const body=await approvalBody();
  await db.workerProfile.update({where:{id:worker.id},data:{approvalStatus:'PENDING'}});
  await expect(core.review(admin.id,worker.id,body)).rejects.toThrow('APPROVED_ACTIVE_WORKER_REQUIRED');
});
test('reject deletes candidate ciphertext, revokes session and lets worker re-enroll with a new version',async()=>{
  await candidate();const body=await approvalBody();
  expect(await core.rejectReviewRequest(admin.id,worker.id,{requestId:body.requestId,reason:'synthetic mismatch'})).toMatchObject({candidateDeleted:true});
  expect((await db.biometricTemplate.findFirst()).encrypted).toBeNull();
  await candidate();expect((await core.adminReviewRequest(admin.id,worker.id)).request.kind).toBe('REENROLLMENT');
  await approve();expect((await core.status(user.id)).trusted).toBe(true);
});
test('withdraw during pending review prevents delayed approval and old proof use',async()=>{
  await candidate();const body=await approvalBody();await core.withdraw(user.id);
  await expect(core.review(admin.id,worker.id,body)).rejects.toThrow('PENDING_ENROLLMENT_REQUIRED');
  expect(await db.biometricReview.count()).toBe(0);
});
test.each(['FAIL','NOT_EVALUATED','INCONCLUSIVE'])('PAD %s cannot create a candidate for Admin to approve',async padDecision=>{
  gateway.enroll.mockImplementation(async i=>({...evidence(i,true),padDecision}));
  await expect(candidate()).rejects.toThrow('FACE_PAD_REJECTED');
  expect(await core.adminReviewRequest(admin.id,worker.id)).toEqual({request:null});
});
test.each([{identityDecision:'NON_MATCH',identityScore:.1},{identityScore:NaN},{padModelVersion:'unapproved'},{qualityDecision:'FAIL'}])('invalid verification evidence cannot issue proof %#',async change=>{
  await trusted();gateway.verify.mockImplementation(async i=>({...evidence(i),...change}));
  await expect(issue()).rejects.toThrow();expect(await db.biometricProof.count()).toBe(0);
});
test('AI unavailable fails closed after supervised enrollment',async()=>{
  await trusted();gateway.capabilities.mockRejectedValue(new Error('synthetic unavailable'));
  await expect(session('ORDER')).rejects.toThrow();expect(await db.biometricProof.count()).toBe(0);
});
test('BEFORE checks proof without consuming it; start consumes once and replay is refused',async()=>{
  await trusted();await expect(core.workerTx(user.id,(tx,w)=>core.requireOrderProof(tx,w.id,order.id))).rejects.toThrow('ORDER_FACE_PROOF_REQUIRED');
  const issued=await issue();
  for(let i=0;i<2;i++)await core.workerTx(user.id,(tx,w)=>core.requireOrderProof(tx,w.id,order.id));
  expect((await db.biometricProof.findUnique({where:{id:issued.proof.id}})).consumedAt).toBeNull();
  const workflow=new OrderWorkflowService(db,{},core);
  await workflow.transition(order.id,user.id,'IN_PROGRESS');
  expect((await db.biometricProof.findUnique({where:{id:issued.proof.id}})).consumedAt).not.toBeNull();
  await expect(core.workerTx(user.id,(tx,w)=>core.consumeOrder(tx,w.id,order.id))).rejects.toThrow();
});
test('missing BEFORE rolls back proof consumption, audit, order and history',async()=>{
  await trusted();const issued=await issue();await db.orderImage.deleteMany({where:{orderId:order.id}});
  const before=await db.orderStatusHistory.count({where:{orderId:order.id}});
  await expect(new OrderWorkflowService(db,{},core).transition(order.id,user.id,'IN_PROGRESS')).rejects.toThrow('MISSING_BEFORE_PHOTO');
  expect((await db.biometricProof.findUnique({where:{id:issued.proof.id}})).consumedAt).toBeNull();
  expect((await db.order.findUnique({where:{id:order.id}})).status).toBe('ARRIVED');
  expect(await db.orderStatusHistory.count({where:{orderId:order.id}})).toBe(before);
  expect(await db.biometricAudit.count({where:{action:'ORDER_PROOF_CONSUMED'}})).toBe(0);
});
test('concurrent start requests commit one proof consumption and one transition',async()=>{
  await trusted();const issued=await issue();const workflow=new OrderWorkflowService(db,{},core);
  const results=await Promise.all([workflow.transition(order.id,user.id,'IN_PROGRESS'),workflow.transition(order.id,user.id,'IN_PROGRESS')]);
  expect(results.filter(r=>r.changed)).toHaveLength(1);
  expect((await db.biometricProof.findUnique({where:{id:issued.proof.id}})).consumedAt).not.toBeNull();
  expect(await db.biometricAudit.count({where:{action:'ORDER_PROOF_CONSUMED'}})).toBe(1);
});
test('trusted initial enrollment never permits ORDER capture before ARRIVED',async()=>{
  await trusted();await db.order.update({where:{id:order.id},data:{status:'WORKER_EN_ROUTE'}});
  await expect(session('ORDER')).rejects.toThrow('FACE_STAGE_NOT_ALLOWED');
});
test('key rotation reads old key ID and a missing retired key fails closed',async()=>{
  await trusted();options.keys.k2=randomBytes(32);options.currentKeyId='k2';
  expect((await issue()).verified).toBe(true);
  delete options.keys.k1;
  const s=await session('ORDER');await expect(submit(s)).rejects.toThrow('FACE_EVIDENCE_REJECTED');
  expect((await db.biometricTemplate.findFirst()).keyId).toBe('k1');
});
test('expired Order Proof cannot authorize BEFORE or start',async()=>{
  await trusted();options.orderMs=10;await issue();await new Promise(r=>setTimeout(r,20));
  await expect(core.workerTx(user.id,(tx,w)=>core.requireOrderProof(tx,w.id,order.id))).rejects.toThrow('ORDER_FACE_PROOF_REQUIRED');
});
test('wrong worker/order and changed assignment cannot consume proof',async()=>{
  await trusted();const issued=await issue();
  const other=await db.order.create({data:{customerId:customer.id,workerId:worker.id,categoryId:order.categoryId,status:'ARRIVED',addressText:'Synthetic',lat:10,lng:106,estimatedPrice:100000}});
  await expect(core.workerTx(user.id,(tx,w)=>core.requireOrderProof(tx,w.id,other.id))).rejects.toThrow('ORDER_FACE_PROOF_REQUIRED');
  const another=await db.user.create({data:{role:'WORKER',workerProfile:{create:{approvalStatus:'APPROVED'}}},include:{workerProfile:true}});
  await db.order.update({where:{id:order.id},data:{workerId:another.workerProfile.id}});
  await expect(core.workerTx(user.id,(tx,w)=>core.consumeOrder(tx,w.id,order.id))).rejects.toThrow('ORDER_ACCESS_DENIED');
  expect((await db.biometricProof.findUnique({where:{id:issued.proof.id}})).consumedAt).toBeNull();
});
test('revoked template cannot authorize a current proof',async()=>{
  await trusted();await issue();await core.withdraw(user.id);
  await expect(core.workerTx(user.id,(tx,w)=>core.requireOrderProof(tx,w.id,order.id))).rejects.toThrow('ORDER_FACE_PROOF_REQUIRED');
});
test('experimental inference remains unevaluated and its durable proof cannot cross policy mode',async()=>{
  options.experimentalPad=true;gateway.capabilities.mockResolvedValue({identityModelReady:true,modelVersion:'synthetic-model',padEvaluated:false,padExperimentalReady:true,padThreshold:.6,padModelVersion:'synthetic-pad',padMode:'experimental'});
  await trusted();await issue();expect((await core.status(user.id)).padEvaluated).toBe(false);
  options.experimentalPad=false;
  expect(await core.status(user.id,order.id)).toMatchObject({canUseOrderProof:false,orderProof:null});
  await expect(core.workerTx(user.id,(tx,w)=>core.requireOrderProof(tx,w.id,order.id))).rejects.toThrow('PROOF_POLICY_NOT_APPROVED');
});
test('online still requires wallet and professional services, never Daily FaceID or initial face approval',async()=>{
  await db.workerWallet.create({data:{workerId:worker.id,balance:1000000}});
  const service=await db.service.create({data:{categoryId:order.categoryId,name:'Synthetic offered',basePrice:100000}});
  await db.workerService.create({data:{workerId:worker.id,serviceId:service.id,approvalStatus:'APPROVED'}});
  expect(await new WorkersService(db,{}, {},core).updateAvailability(user.id,{isOnline:true,lat:10,lng:106})).toMatchObject({isOnline:true});
  expect(await db.biometricProof.count()).toBe(0);expect(await db.biometricTemplate.count()).toBe(0);
});
test('real Nest HTTP binds initial Admin approval, then issues scoped proof without another review',async()=>{
  const {Test}=require('@nestjs/testing');const request=require('supertest');
  const {JwtAuthGuard}=require('../../src/modules/auth/guards/jwt-auth.guard');
  const {RolesGuard}=require('../../src/modules/auth/guards/roles.guard');
  const {Reflector}=require('@nestjs/core');
  const module=await Test.createTestingModule({controllers:[FaceCoreController,FaceReviewController],providers:[Reflector,RolesGuard,FaceReadyGuard,{provide:FaceCoreService,useValue:core}]})
    .overrideGuard(JwtAuthGuard).useValue({canActivate:async ctx=>{const req=ctx.switchToHttp().getRequest();const actor=await db.user.findUnique({where:{id:req.headers['x-test-user']||''}});if(!actor||actor.status!=='ACTIVE')return false;req.user={userId:actor.id,role:actor.role};return true;}}).compile();
  const app=module.createNestApplication();await app.init();const http=request(app.getHttpServer());
  try {
    const enrollSession=await http.post('/workers/me/face/sessions').set('x-test-user',user.id).send({purpose:'ENROLLMENT',requestKey:randomUUID()});
    expect(enrollSession.status).toBe(201);
    const capture=await http.post(`/workers/me/face/sessions/${enrollSession.body.data.id}/capture`).set('x-test-user',user.id).field('nonce',enrollSession.body.data.nonce).field('evidenceConsent','true').attach('identityDocument',jpeg,{filename:'document.jpg',contentType:'image/jpeg'}).attach('image',jpeg,{filename:'synthetic.jpg',contentType:'image/jpeg'});
    expect(capture.status).toBe(201);expect(capture.body.data).toMatchObject({enrolled:true,pendingIdentityReview:true,trusted:false,verified:false});
    const pending=await http.get('/workers/me/face/capabilities').set('x-test-user',user.id);
    expect(pending.body.data.enrollmentStatus).toBe('PENDING_IDENTITY_REVIEW');
    const body=await approvalBody();
    const mediaUrl=`/admin/workers/${worker.id}/face/review-request/${body.requestId}/images`;
    expect((await http.get(mediaUrl).set('x-test-user',user.id)).status).toBe(403);
    const media=await http.get(mediaUrl).set('x-test-user',admin.id);
    expect(media.status).toBe(200); expect(media.headers['cache-control']).toContain('no-store');
    expect(media.body.data).toMatchObject({requestId:body.requestId,identityDocument:photo});
    expect((await http.post(`/admin/workers/${worker.id}/face/identity-reviews`).set('x-test-user',user.id).send(body)).status).toBe(403);
    expect((await http.post(`/admin/workers/${worker.id}/face/identity-reviews`).set('x-test-user',admin.id).send(body)).status).toBe(201);
    const s=await http.post('/workers/me/face/sessions').set('x-test-user',user.id).send({purpose:'ORDER',orderId:order.id,requestKey:randomUUID()});expect(s.status).toBe(201);
    const response=await http.post(`/workers/me/face/sessions/${s.body.data.id}/capture`).set('x-test-user',user.id).field('nonce',s.body.data.nonce).attach('image',Buffer.from('synthetic gateway seam'),{filename:'synthetic.jpg',contentType:'image/jpeg'});
    expect(response.status).toBe(201);expect(response.body.data.verified).toBe(true);
    expect(await db.biometricReview.count()).toBe(1);
  } finally {await app.close();}
});

test('remote review retains exact encrypted images and requires the reviewing admin to view them', async () => {
  const s = await candidate();
  const record = await db.biometricEnrollmentEvidence.findUnique({ where: { sessionId: s.id } });
  expect(record.encrypted.ciphertext).toBeDefined();
  expect(JSON.stringify(record.encrypted)).not.toContain(photo);
  const { request } = await core.adminReviewRequest(admin.id, worker.id);
  expect(request).toMatchObject({ reviewMethod: 'REMOTE_IMAGES', evidenceAvailable: true, canApprove: true });
  const body = { requestId: request.id, kind: request.kind, reviewedIdentity: true, reviewedImages: true, evidenceDigest: request.evidenceDigest, reason: 'Synthetic comparison', expiresAt: request.expiresAt.toISOString() };
  await expect(core.review(admin.id, worker.id, body)).rejects.toThrow('REVIEW_IMAGES_NOT_VIEWED');
  await expect(core.adminReviewImages(user.id, worker.id, s.id)).rejects.toThrow('ACTIVE_ADMIN_REQUIRED');
  await expect(core.adminReviewImages(admin.id, worker.id, randomUUID())).rejects.toThrow('PENDING_ENROLLMENT_REQUIRED');
  expect(await core.adminReviewImages(admin.id, worker.id, s.id)).toMatchObject({ requestId: s.id, selfie: photo, identityDocument: photo });
  await core.review(admin.id, worker.id, body);
  expect((await db.biometricEnrollmentEvidence.findUnique({ where: { sessionId: s.id } })).encrypted).toBeNull();
  expect((await db.biometricTemplate.findFirst()).encrypted).not.toBeNull();
  await expect(core.adminReviewImages(admin.id, worker.id, s.id)).rejects.toThrow('PENDING_ENROLLMENT_REQUIRED');
});

test('missing explicit image consent or document never reaches inference or stores a template', async () => {
  const s = await session('ENROLLMENT');
  await expect(core.submit(user.id, s.id, { nonce: s.nonce, photo })).rejects.toThrow('REMOTE_EVIDENCE_CONSENT_REQUIRED');
  await expect(core.submit(user.id, s.id, { nonce: s.nonce, photo, evidenceConsent: true })).rejects.toThrow('IDENTITY_DOCUMENT_AND_SELFIE_REQUIRED');
  expect(gateway.enroll).not.toHaveBeenCalled();
  expect(await db.biometricEnrollmentEvidence.count()).toBe(0);
  expect(await db.biometricTemplate.count()).toBe(0);
});

test('changed document on transport retry is rejected and source images cannot be rebound in SQL', async () => {
  const s = await candidate();
  const changed = `data:image/jpeg;base64,${Buffer.from([255,216,...Buffer.from('another-document'),255,217]).toString('base64')}`;
  await expect(core.submit(user.id, s.id, { nonce: s.nonce, photo, identityDocument: changed, evidenceConsent: true })).rejects.toThrow('REPLAY_PAYLOAD_CHANGED');
  await expect(db.biometricEnrollmentEvidence.update({ where: { sessionId: s.id }, data: { documentDigest: 'b'.repeat(64) } })).rejects.toThrow('ENROLLMENT_EVIDENCE_IMMUTABLE');
  await core.withdraw(user.id);
  expect((await db.biometricEnrollmentEvidence.findUnique({ where: { sessionId: s.id } })).encrypted).toBeNull();
});

test('expired remote images are unavailable and approval cannot revive them', async () => {
  await candidate(); const body = await approvalBody();
  const realNow = core.now.bind(core);
  core.now = async tx => new Date(+(await realNow(tx)) + 25 * 60 * 60 * 1000);
  await expect(core.adminReviewImages(admin.id, worker.id, body.requestId)).rejects.toThrow('REMOTE_REVIEW_EVIDENCE_UNAVAILABLE');
  await expect(core.review(admin.id, worker.id, body)).rejects.toThrow('REMOTE_REVIEW_EVIDENCE_REQUIRED');
  expect((await db.biometricTemplate.findFirst()).reviewId).toBeNull();
  await core.purgeExpiredEvidence();
  expect((await db.biometricEnrollmentEvidence.findFirst()).encrypted).toBeNull();
});

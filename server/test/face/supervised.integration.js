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
import { FaceReviewManagementService } from '../../src/modules/workers/face/face-review-management.service';
import { FaceReviewManagementController } from '../../src/modules/workers/face/face-review-management.controller';
import { WorkerNotificationsService } from '../../src/modules/worker-notifications/worker-notifications.service';
import { WorkerNotificationsController } from '../../src/modules/worker-notifications/worker-notifications.controller';
import { WorkerNotificationDispatcher } from '../../src/modules/worker-notifications/worker-notification-dispatcher.service';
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
  core = new SupervisedFaceCoreService(db, gateway, null, options);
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
  const module=await Test.createTestingModule({controllers:[FaceCoreController,FaceReviewController,FaceReviewManagementController,WorkerNotificationsController],providers:[Reflector,RolesGuard,FaceReadyGuard,{provide:FaceCoreService,useValue:core},{provide:FaceReviewManagementService,useValue:new FaceReviewManagementService(db,core)},{provide:WorkerNotificationsService,useValue:new WorkerNotificationsService(db)}]})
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
    const managed=await http.get('/admin/face-reviews?status=VERIFIED').set('x-test-user',admin.id);
    expect(managed.status).toBe(200);expect(managed.body.data.stats.VERIFIED).toBe(1);
    expect((await http.get('/admin/face-reviews?status=INVALID').set('x-test-user',admin.id)).status).toBe(400);
    expect((await http.get('/admin/face-reviews?page=0').set('x-test-user',admin.id)).status).toBe(400);
    expect((await http.get('/admin/face-reviews').set('x-test-user',user.id)).status).toBe(403);
    const detail=await http.get(`/admin/face-reviews/${worker.id}`).set('x-test-user',admin.id);
    expect(detail.body.data.worker.status).toBe('VERIFIED');
    const inbox=await http.get('/workers/me/notifications').set('x-test-user',user.id);
    expect(inbox.status).toBe(200);expect(inbox.body.data.items.some(n=>n.type==='FACE_INITIAL_IDENTITY_APPROVED')).toBe(true);
    expect((await http.get('/workers/me/notifications?workerId=other').set('x-test-user',user.id)).status).toBe(400);
    expect((await http.get('/workers/me/notifications').set('x-test-user',admin.id)).status).toBe(403);
    expect((await http.patch('/workers/me/notifications/read-all').set('x-test-user',user.id)).body.data.unreadCount).toBe(0);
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

test('review changes are emitted only after successful mutations, never after rollback', async () => {
  const changed = jest.fn(); core.events = { changed };
  await candidate(); expect(changed).toHaveBeenLastCalledWith(worker.id, 'SUBMITTED');
  const body = await approvalBody(); changed.mockClear();
  const audit = jest.spyOn(core, 'audit').mockRejectedValue(new Error('synthetic audit rollback'));
  await expect(core.review(admin.id, worker.id, body)).rejects.toThrow('synthetic audit rollback');
  expect(changed).not.toHaveBeenCalled(); expect((await db.biometricTemplate.findFirst()).reviewId).toBeNull();
  audit.mockRestore();
  await core.review(admin.id, worker.id, body); expect(changed).toHaveBeenLastCalledWith(worker.id, 'APPROVED');
  await core.withdraw(user.id); expect(changed).toHaveBeenLastCalledWith(worker.id, 'WITHDRAWN');
});

test('two authenticated admin windows receive real Socket.IO events; worker cannot subscribe', async () => {
  const { Test } = require('@nestjs/testing');
  const { JwtService } = require('@nestjs/jwt');
  const { io } = require('socket.io-client');
  const { FaceReviewGateway } = require('../../src/modules/workers/face/face-review.gateway');
  const { PrismaService } = require('../../src/infrastructure/database/prisma.service');
  const { RedisService } = require('../../src/infrastructure/redis/redis.service');
  const subscriber = { subscribe: async () => {}, on: () => {}, quit: async () => {} };
  const module = await Test.createTestingModule({ providers: [FaceReviewGateway,
    { provide: PrismaService, useValue: db }, { provide: RedisService, useValue: { getClient: () => ({ duplicate: () => subscriber, publish: async () => 1 }) } },
  ] }).compile();
  const app = module.createNestApplication(); const clients = [];
  const once = (socket, event) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.off(event, handler); reject(new Error(`Missing ${event}`)); }, 3000);
    const handler = data => { clearTimeout(timer); resolve(data); };
    socket.once(event, handler);
  });
  try {
    await app.listen(0, '127.0.0.1'); core.events = module.get(FaceReviewGateway);
    const url = `http://127.0.0.1:${app.getHttpServer().address().port}/face-reviews`;
    const jwt = new JwtService({ secret: process.env.JWT_SECRET || 'super-secret' });
    const connect = id => {
      const socket = io(url, { auth: { token: jwt.sign({ sub: id }, { expiresIn: '1h' }) }, transports: ['websocket'], reconnection: false, autoConnect: false });
      clients.push(socket); return socket;
    };
    const a = connect(admin.id), b = connect(admin.id), forbidden = connect(user.id);
    const ready = [once(a, 'connect'), once(b, 'connect'), once(forbidden, 'connect_error')];
    clients.forEach(socket => socket.connect()); await Promise.all(ready);
    expect(forbidden.connected).toBe(false);
    const first = [once(a, 'face-review:changed'), once(b, 'face-review:changed')];
    await candidate();
    for (const event of await Promise.all(first)) {
      expect(event).toMatchObject({ workerId: worker.id, action: 'SUBMITTED' });
      expect(Object.keys(event).sort()).toEqual(['action', 'at', 'eventId', 'workerId']);
    }
    const approved = [once(a, 'face-review:changed'), once(b, 'face-review:changed')];
    await approve();
    expect((await Promise.all(approved)).every(event => event.action === 'APPROVED')).toBe(true);
    expect((await db.biometricTemplate.findFirst()).reviewId).not.toBeNull();
  } finally { clients.forEach(socket => socket.disconnect()); await app.close(); core.events = null; }
});

test('management keeps approved identities visible after evidence deletion, with reviewer and decision history', async () => {
  await trusted();
  const service = new FaceReviewManagementService(db, core);
  const list = await service.list(admin.id, { status: 'VERIFIED', page: 1, limit: 10 });
  expect(list.stats).toMatchObject({ ALL: 1, VERIFIED: 1, PENDING: 0 });
  expect(list.data[0]).toMatchObject({ id: worker.id, status: 'VERIFIED', templateVersion: 1, reviewedBy: { id: admin.id } });
  const detail = await service.detail(admin.id, worker.id);
  expect(detail.worker.status).toBe('VERIFIED');
  expect(detail.history.map(item => item.action)).toContain('INITIAL_IDENTITY_APPROVED');
  expect(detail.history.find(item => item.action === 'INITIAL_IDENTITY_APPROVED').reason).toBe('synthetic supervised test only');
  expect((await db.biometricEnrollmentEvidence.findFirst()).encrypted).toBeNull();
  expect(JSON.stringify({ list, detail })).not.toMatch(/"(encrypted|ciphertext|captureDigest|documentDigest|evidenceReference|idCardNumber)"/);
  await expect(service.list(user.id)).rejects.toThrow('ACTIVE_ADMIN_REQUIRED');
});

test('management distinguishes rejection, withdrawal and new submissions, preserving the rejection reason', async () => {
  const s = await candidate(), service = new FaceReviewManagementService(db, core);
  await core.rejectReviewRequest(admin.id, worker.id, { requestId: s.id, reason: 'Synthetic: document glare' });
  expect((await service.detail(admin.id, worker.id)).worker).toMatchObject({ status: 'REJECTED', reason: 'Synthetic: document glare' });
  await candidate();
  expect((await service.detail(admin.id, worker.id)).worker).toMatchObject({ status: 'PENDING', templateVersion: 2 });
  await approve(); await core.withdraw(user.id);
  const detail = await service.detail(admin.id, worker.id);
  expect(detail.worker.status).toBe('WITHDRAWN');
  expect(detail.history.map(item => item.action)).toEqual(expect.arrayContaining(['INITIAL_IDENTITY_REJECTED', 'INITIAL_IDENTITY_APPROVED', 'WITHDRAW_AND_DELETE']));
});

test('management filters globally before pagination and keeps total counts independent of search', async () => {
  await candidate();
  await db.user.create({ data: { role: 'WORKER', workerProfile: { create: { approvalStatus: 'APPROVED', fullName: 'Another partner' } } } });
  const service = new FaceReviewManagementService(db, core);
  const first = await service.list(admin.id, { status: 'ALL', page: 1, limit: 1 });
  expect(first.data[0].status).toBe('PENDING');
  expect(first.pagination).toMatchObject({ total: 2, totalPages: 2 });
  const searched = await service.list(admin.id, { status: 'ALL', search: 'Another', page: 1, limit: 10 });
  expect(searched.data).toHaveLength(1); expect(searched.data[0].status).toBe('NOT_ENROLLED');
  expect(searched.stats).toMatchObject({ ALL: 2, PENDING: 1, NOT_ENROLLED: 1 });
  jest.spyOn(core, 'now').mockResolvedValue(new Date(Date.now() + REMOTE_REVIEW_MS + 1000));
  const expired = await service.list(admin.id, { status: 'NEEDS_ACTION' });
  expect(expired.data).toHaveLength(1); expect(expired.stats.PENDING).toBe(0);
});

test('worker inbox records each order event, deduplicates retries and rolls back with the source transaction', async () => {
  const service = new WorkerNotificationsService(db);
  const history = await db.orderStatusHistory.create({ data: { orderId: order.id, status: 'COMPLETED', changedBy: customer.id } });
  expect((await service.list(user.id)).items.some(item => item.type === 'ORDER_COMPLETED')).toBe(true);
  await db.$executeRaw`SELECT worker_inbox_order(h) FROM order_status_histories h WHERE id=${history.id}`;
  expect(await db.workerNotification.count({ where: { eventKey: `order-history:${history.id}` } })).toBe(1);
  const before = await db.workerNotification.count();
  await expect(db.$transaction(async tx => {
    await tx.orderStatusHistory.create({ data: { orderId: order.id, status: 'CANCELLED', note: 'Synthetic cancellation' } });
    throw new Error('rollback source');
  })).rejects.toThrow('rollback source');
  expect(await db.workerNotification.count()).toBe(before);
});

test('profile approval/rejection and FaceID outcomes reach the worker inbox with actual reasons', async () => {
  await db.workerProfile.update({ where: { id: worker.id }, data: { approvalStatus: 'PENDING' } });
  await db.workerProfile.update({ where: { id: worker.id }, data: { approvalStatus: 'REJECTED', approvalRejectionReason: 'Synthetic: missing qualification' } });
  const rejection = await db.workerNotification.findFirst({ where: { workerId: worker.id, type: 'PROFILE_REJECTED' } });
  expect(rejection.body).toBe('Synthetic: missing qualification');
  await db.workerProfile.update({ where: { id: worker.id }, data: { approvalStatus: 'APPROVED', approvalRejectionReason: null } });
  await db.workerProfile.update({ where: { id: worker.id }, data: { approvalStatus: 'APPROVED' } });
  expect(await db.workerNotification.count({ where: { type: 'PROFILE_APPROVED' } })).toBe(1);
  const s = await candidate();
  await core.rejectReviewRequest(admin.id, worker.id, { requestId: s.id, reason: 'Synthetic: wrong document' });
  expect((await db.workerNotification.findFirst({ where: { type: 'FACE_INITIAL_IDENTITY_REJECTED' } })).body).toContain('Synthetic: wrong document');
});

test('worker inbox contains service, masked bank and real wallet events without merging unrelated filters', async () => {
  const svc = await db.service.create({ data: { categoryId: order.categoryId, name: 'Synthetic plumbing', basePrice: 100000 } });
  await db.workerServiceAudit.create({ data: { workerId: worker.id, serviceId: svc.id, action: 'APPROVED', actorId: admin.id } });
  const bank = await db.bank.create({ data: { code: `synthetic-${randomUUID().slice(0,8)}`, name: 'Synthetic bank' } });
  const account = await db.workerBankAccount.create({ data: { workerId: worker.id } });
  const version = await db.workerBankAccountVersion.create({ data: { bankAccountId: account.id, version: 1, bankId: bank.id, bankCode: bank.code, bankName: bank.name,
    encryptedAccountNumber: 'synthetic-encrypted-only', lastFour: '1234', holderName: 'SYNTHETIC WORKER', workerNameAtSubmission: 'Synthetic', clientRequestId: randomUUID(), requestHash: 'a'.repeat(64) } });
  await db.bankAccountAudit.create({ data: { versionId: version.id, actorId: user.id, action: 'SUBMITTED' } });
  const wallet = await db.workerWallet.create({ data: { workerId: worker.id, balance: 500000 } });
  await db.walletTransaction.create({ data: { walletId: wallet.id, type: 'DEPOSIT', amount: 500000, idempotencyKey: 'test-deposit' } });
  const service = new WorkerNotificationsService(db);
  const accountInbox = await service.list(user.id, { category: 'ACCOUNT' });
  expect(accountInbox.items.map(item => item.type)).toEqual(expect.arrayContaining(['SERVICE_APPROVED', 'BANK_SUBMITTED']));
  expect(accountInbox.items.every(item => item.category === 'ACCOUNT')).toBe(true);
  expect(accountInbox.items.find(item => item.type === 'BANK_SUBMITTED').body).toContain('1234');
  expect(JSON.stringify(accountInbox)).not.toContain('synthetic-encrypted-only');
  const incomeInbox = await service.list(user.id, { category: 'EARNING' });
  expect(incomeInbox.items).toHaveLength(1); expect(incomeInbox.items[0].body).toContain('+500000');
});

test('read status persists, read-all is scoped to the owner, and IDs cannot read another worker inbox', async () => {
  const other = await db.user.create({ data: { role: 'WORKER', workerProfile: { create: { approvalStatus: 'APPROVED' } } }, include: { workerProfile: true } });
  const message = await db.workerNotification.create({ data: { workerId: other.workerProfile.id, eventKey: 'private', category: 'ACCOUNT', type: 'TEST', title: 'Private message', body: 'Other owner', target: 'PROFILE' } });
  const service = new WorkerNotificationsService(db);
  await expect(service.read(user.id, message.id)).rejects.toThrow('NOTIFICATION_NOT_FOUND');
  await expect(service.list(admin.id)).rejects.toThrow('ACTIVE_WORKER_REQUIRED');
  const own = (await service.list(user.id)).items[0];
  const read = await service.read(user.id, own.id); expect(read.readAt).not.toBeNull();
  expect((await service.read(user.id, own.id)).readAt).toEqual(read.readAt);
  expect((await service.readAll(user.id)).unreadCount).toBe(0);
  expect((await service.unread(other.id)).unreadCount).toBe(1);
  await expect(db.workerNotification.update({ where: { id: message.id }, data: { workerId: worker.id } })).rejects.toThrow('WORKER_NOTIFICATION_IMMUTABLE');
});

test('durable notification outbox retries failed delivery and clears only after publish succeeds', async () => {
  const publish = jest.fn().mockRejectedValueOnce(new Error('redis offline'));
  const dispatcher = new WorkerNotificationDispatcher(db, { getClient: () => ({ publish }) });
  await dispatcher.dispatch();
  expect(await db.workerNotification.count({ where: { broadcastAt: null } })).toBeGreaterThan(0);
  publish.mockResolvedValue(1); await dispatcher.dispatch();
  expect(await db.workerNotification.count({ where: { broadcastAt: null } })).toBe(0);
  expect(publish).toHaveBeenCalledWith('worker:notifications:changed', JSON.stringify({ workerId: worker.id, profileChanged: false }));
});

test('eligible new-order offers persist once per worker and point to live available jobs', async () => {
  const { persistWorkerOfferNotifications } = require('../../src/modules/worker-notifications/worker-offer-notifications');
  const offered = await db.order.create({ data: { customerId: customer.id, categoryId: order.categoryId, status: 'SEARCHING_WORKER', addressText: 'Synthetic', lat: 10, lng: 106, estimatedPrice: 100000 } });
  for (let i = 0; i < 2; i++) await persistWorkerOfferNotifications(db, [{ workerId: worker.id }], { id: offered.id });
  const offers = await db.workerNotification.findMany({ where: { type: 'NEW_ORDER' } });
  expect(offers).toHaveLength(1); expect(offers[0].target).toBe('AVAILABLE_JOBS');
  await db.order.update({ where: { id: offered.id }, data: { status: 'MATCHED', workerId: worker.id } });
  await persistWorkerOfferNotifications(db, [{ workerId: worker.id }], { id: offered.id });
  expect(await db.workerNotification.count({ where: { type: 'NEW_ORDER' } })).toBe(1);
});

test('wallet rejection and support staff replies reach their worker, without copying private attachment data', async () => {
  const request = await db.workerWalletRequest.create({ data: { workerId: worker.id, kind: 'TOPUP', amount: 100000, clientRequestId: randomUUID(), requestHash: 'a'.repeat(64), transferCode: randomUUID() } });
  await db.workerWalletRequest.update({ where: { id: request.id }, data: { status: 'REJECTED', reviewedAt: new Date(), reviewNote: 'Synthetic: transfer not found' } });
  const ticket = await db.supportTicket.create({ data: { ticketCode: `S-${randomUUID().slice(0,8)}`, requesterId: user.id, requesterRole: 'WORKER', category: 'TECHNICAL', subject: 'Synthetic support', description: 'Synthetic test only', clientRequestId: randomUUID() } });
  await db.supportMessage.create({ data: { ticketId: ticket.id, senderId: admin.id, senderRole: 'ADMIN', body: 'Private staff reply', clientRequestId: randomUUID() } });
  await db.supportTicketHistory.create({ data: { ticketId: ticket.id, action: 'STATUS_CHANGED', actorId: admin.id, fromStatus: 'OPEN', toStatus: 'IN_PROGRESS' } });
  const inbox = await new WorkerNotificationsService(db).list(user.id);
  expect(inbox.items.map(item => item.type)).toEqual(expect.arrayContaining(['WALLET_REQUEST_REJECTED', 'SUPPORT_REPLY', 'SUPPORT_STATUS']));
  expect(inbox.items.find(item => item.type === 'WALLET_REQUEST_REJECTED').body).toContain('transfer not found');
  expect(inbox.items.find(item => item.type === 'SUPPORT_REPLY').targetId).toBe(ticket.id);
  expect(JSON.stringify(inbox)).not.toContain('Private staff reply');
});

test('notification dispatcher reaches only the authenticated worker room on real sockets', async () => {
  const { Test } = require('@nestjs/testing'), { JwtService } = require('@nestjs/jwt'), { io } = require('socket.io-client');
  const { OrderGateway } = require('../../src/modules/orders/orders.gateway');
  const { PrismaService } = require('../../src/infrastructure/database/prisma.service');
  const { RedisService } = require('../../src/infrastructure/redis/redis.service');
  const callbacks = []; const subscriber = { subscribe: () => {}, on: (event, callback) => { if (event === 'message') callbacks.push(callback); } };
  const redis = { getClient: () => ({ duplicate: () => subscriber, publish: async (channel, message) => { callbacks.forEach(callback => callback(channel, message)); return 1; } }) };
  const module = await Test.createTestingModule({ providers: [OrderGateway, { provide: PrismaService, useValue: db }, { provide: RedisService, useValue: redis }] }).compile();
  const app = module.createNestApplication(), clients = [];
  const other = await db.user.create({ data: { role: 'WORKER', workerProfile: { create: { approvalStatus: 'APPROVED' } } } });
  const once = (socket, event) => new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error(`Missing ${event}`)), 3000); socket.once(event, value => { clearTimeout(timer); resolve(value); }); });
  try {
    await app.listen(0, '127.0.0.1');
    const url = `http://127.0.0.1:${app.getHttpServer().address().port}/orders`, jwt = new JwtService({ secret: process.env.JWT_SECRET || 'super-secret' });
    const connect = id => { const client = io(url, { auth: { token: jwt.sign({ sub: id }, { expiresIn: '1h' }) }, transports: ['websocket'], reconnection: false, autoConnect: false }); clients.push(client); return client; };
    const mine = connect(user.id), theirs = connect(other.id);
    const ready = [once(mine, 'connect'), once(theirs, 'connect')]; clients.forEach(client => client.connect()); await Promise.all(ready);
    theirs.emit('join_room', { role: 'WORKER', profileId: worker.id, userId: user.id });
    const receivedOther = jest.fn(); theirs.on('worker-notifications:changed', receivedOther);
    const received = once(mine, 'worker-notifications:changed'); await new WorkerNotificationDispatcher(db, redis).dispatch();
    expect(await received).toMatchObject({ workerId: worker.id }); await new Promise(resolve => setTimeout(resolve, 30));
    expect(receivedOther).not.toHaveBeenCalled();
  } finally { clients.forEach(client => client.disconnect()); await app.close(); }
});

test('confirmed payment appears under income and is not duplicated when payment metadata changes', async () => {
  const payment = await db.payment.create({ data: { orderId: order.id, amount: 200000, method: 'CASH', status: 'PENDING' } });
  expect(await db.workerNotification.count({ where: { type: 'PAYMENT_CONFIRMED' } })).toBe(0);
  await db.payment.update({ where: { id: payment.id }, data: { status: 'PAID', paidAt: new Date() } });
  await db.payment.update({ where: { id: payment.id }, data: { transactionCode: 'synthetic-reference' } });
  const items = (await new WorkerNotificationsService(db).list(user.id, { category: 'EARNING' })).items;
  expect(items.filter(item => item.type === 'PAYMENT_CONFIRMED')).toHaveLength(1);
  expect(items[0]).toMatchObject({ target: 'ORDER', targetId: order.id }); expect(items[0].body).toContain('200000');
});

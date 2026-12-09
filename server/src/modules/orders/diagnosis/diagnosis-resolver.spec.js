import { resolveDiagnosis } from './diagnosis-resolver';
const cat={id:'c1',slug:'dien-lanh',name:'Điện lạnh',isActive:true,basePrice:100};
const target={id:'t1',slug:'may-lanh',categoryId:'c1',name:'Máy lạnh',isActive:true};
const imageUrl='https://res.cloudinary.com/demo/image.jpg';
export const setup=()=>{
 const services=Array.from({length:7},(_,i)=>({id:`s${i}`,targetId:'t1',categoryId:'c1',isActive:true,name:`Service ${i}`,basePrice:100+i,maxPrice:null}));
 const prisma={serviceCategory:{findMany:jest.fn().mockResolvedValue([cat])},serviceTarget:{findMany:jest.fn().mockResolvedValue([target])},service:{findMany:jest.fn().mockResolvedValue(services)}};
 const ai={confidenceThreshold:.99,diagnoseIncident:jest.fn().mockResolvedValue({engine:'model',recognitionStatus:'RECOGNIZED',suggestedTargetId:'t1',suggestedCategoryId:'wrong-category',confidence:null,targetCandidates:[{targetId:'t1',similarity:.31,rankingScore:.31}]})};
 return {prisma,ai,services};
};
describe('Object-first diagnosis contract',()=>{
 it('uses canonical target category, without category confidence gate or preselecting a service',async()=>{
  const {prisma,ai}=setup();const r=await resolveDiagnosis(prisma,ai,{imageUrl});
  expect(r).toMatchObject({suggestedTargetId:'t1',suggestedCategoryId:'c1',target:null,suggestedServiceId:null,confidence:null,recognitionStatus:'RECOGNIZED'});
  expect(r).not.toHaveProperty('observableAnalysis');expect(r).not.toHaveProperty('questions');expect(prisma.service.findMany).not.toHaveBeenCalled();
 });
 it('returns every active target service without inference or symptom queries',async()=>{
  const {prisma,ai}=setup();const r=await resolveDiagnosis(prisma,ai,{imageUrl,answers:{targetId:'t1'}});
  expect(r.services).toHaveLength(7);expect(r.target.id).toBe('t1');expect(ai.diagnoseIncident).not.toHaveBeenCalled();
  expect(prisma.service.findMany).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({targetId:'t1',categoryId:'c1',isActive:true,target:{isActive:true}})}));
 });
 it('selects only database service and database price',async()=>{
  const {prisma,ai}=setup();const r=await resolveDiagnosis(prisma,ai,{imageUrl,answers:{targetId:'t1',serviceId:'s1'}});
  expect(r).toMatchObject({status:'suggested',source:'manual',suggestedServiceId:'s1',estimatedPriceMin:101,estimatedPriceMax:null});
 });
 it.each(['t-invalid','foreign-target'])('rejects unknown target %s',async id=>{
  const {prisma,ai}=setup();await expect(resolveDiagnosis(prisma,ai,{imageUrl,answers:{targetId:id}})).rejects.toThrow();
 });
 it('rejects target/category mismatch',async()=>{
  const {prisma,ai}=setup();prisma.serviceCategory.findMany.mockResolvedValue([cat,{...cat,id:'c2'}]);
  await expect(resolveDiagnosis(prisma,ai,{imageUrl,answers:{categoryId:'c2',targetId:'t1'}})).rejects.toThrow('TARGET_CATEGORY_MISMATCH');
 });
 it.each(['category','target'])('rejects inactive %s',async kind=>{
  const {prisma,ai}=setup();if(kind==='category')prisma.serviceCategory.findMany.mockResolvedValue([{...cat,isActive:false}]);else prisma.serviceTarget.findMany.mockResolvedValue([{...target,isActive:false}]);
  await expect(resolveDiagnosis(prisma,ai,{imageUrl,answers:{targetId:'t1'}})).rejects.toThrow();
 });
 it('filters disabled or cross-target services and never picks foreign ID',async()=>{
  const {prisma,ai,services}=setup();prisma.service.findMany.mockResolvedValue([{...services[0],isActive:false},{...services[1],targetId:'foreign'}]);
  expect((await resolveDiagnosis(prisma,ai,{imageUrl,answers:{targetId:'t1'}})).services).toEqual([]);
  await expect(resolveDiagnosis(prisma,ai,{imageUrl,answers:{targetId:'t1',serviceId:'s1'}})).rejects.toThrow();
 });
 it('maps ambiguity across categories and discards invented AI IDs',async()=>{
  const {prisma,ai}=setup();ai.diagnoseIncident.mockResolvedValue({engine:'model',recognitionStatus:'AMBIGUOUS',targetCandidates:[{targetId:'t1',similarity:.3},{targetId:'invented',similarity:.9}]});
  const r=await resolveDiagnosis(prisma,ai,{imageUrl});expect(r.suggestedTargetId).toBeNull();expect(r.aiTargetOptions).toEqual([{id:'t1',name:'Máy lạnh',categoryId:'c1'}]);
 });
 it('supports manual selection during AI outage',async()=>{
  const {prisma,ai}=setup();ai.diagnoseIncident.mockResolvedValue({engine:'unavailable',recognitionStatus:'MODEL_UNAVAILABLE'});
  const r=await resolveDiagnosis(prisma,ai,{imageUrl});expect(r.status).toBe('unavailable');expect(r.availableTargets).toHaveLength(1);
 });
 it.each([{symptom:'x'},{symptomIds:['x']},{serviceId:'s1'},{damage:'crack'}])('rejects obsolete/forged answers %j',async answers=>{
  const {prisma,ai}=setup();await expect(resolveDiagnosis(prisma,ai,{imageUrl,answers})).rejects.toThrow();
 });
 it.each(['/etc/passwd','file:///a','http://127.0.0.1/a','https://127.0.0.1/a','https://x:pass@res.cloudinary.com/a'])('rejects unsafe input %s',async url=>{
  const {prisma,ai}=setup();await expect(resolveDiagnosis(prisma,ai,{imageUrl:url})).rejects.toThrow();expect(ai.diagnoseIncident).not.toHaveBeenCalled();
 });
});

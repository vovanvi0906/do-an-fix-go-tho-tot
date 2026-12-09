import { resolveDiagnosis } from './diagnosis-resolver';
import { recognitionFeedback } from './recognition-feedback';
const imageUrl='https://res.cloudinary.com/demo/image.jpg';
it.each(['IMAGE_TOO_DARK','IMAGE_TOO_BLURRY','IMAGE_DIMENSIONS_INVALID','IMAGE_FORMAT_INVALID','IMAGE_MIME_MISMATCH','IMAGE_SIZE_INVALID'])('preserves %s and catalog fallback without querying services',async notes=>{
 const prisma={serviceCategory:{findMany:jest.fn(async()=>[{id:'c',name:'Điện',basePrice:0}])},serviceTarget:{findMany:jest.fn(async()=>[{id:'t',categoryId:'c',name:'Thiết bị'}])},service:{findMany:jest.fn()}};
 const ai={diagnoseIncident:jest.fn(async()=>({engine:'unavailable',recognitionStatus:'INVALID_IMAGE',notes}))};
 const r=await resolveDiagnosis(prisma,ai,{imageUrl});
 expect(r.reasonCodes).toEqual([notes]);expect(r.message).not.toContain('IMAGE_');expect(r.availableTargets).toHaveLength(1);
 expect(r.target).toBeNull();expect(r.suggestedServiceId).toBeNull();expect(prisma.service.findMany).not.toHaveBeenCalled();
});
it('never echoes arbitrary notes or quality reasons on unrelated statuses',()=>{
 expect(recognitionFeedback({recognitionStatus:'INVALID_IMAGE',notes:'private exception detail'})).toEqual({});
 expect(recognitionFeedback({recognitionStatus:'UNKNOWN',notes:'IMAGE_TOO_DARK'})).toEqual({});
});

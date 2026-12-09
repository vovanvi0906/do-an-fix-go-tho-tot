import {resolveDiagnosis} from './diagnosis-resolver';
describe('Object catalog edge cases',()=>{
 const imageUrl='https://res.cloudinary.com/demo/a.jpg';
 function setup(){return {prisma:{serviceCategory:{findMany:jest.fn().mockResolvedValue([{id:'c',name:'Category',slug:'category',basePrice:10}])},serviceTarget:{findMany:jest.fn().mockResolvedValue([{id:'t',categoryId:'c',name:'Target',slug:null}])},service:{findMany:jest.fn().mockResolvedValue([])}},ai:{diagnoseIncident:jest.fn().mockResolvedValue({engine:'model',recognitionStatus:'UNKNOWN',targetCandidates:[]})}};}
 it('does not map absent AI target to a nullable slug',async()=>{const {prisma,ai}=setup();const r=await resolveDiagnosis(prisma,ai,{imageUrl});expect(r.suggestedTargetId).toBeNull();expect(r.suggestedCategoryId).toBeNull();});
 it('returns a clear empty state for target without services',async()=>{const {prisma,ai}=setup();const r=await resolveDiagnosis(prisma,ai,{imageUrl,answers:{targetId:'t'}});expect(r.services).toEqual([]);expect(r.message).toContain('chưa có dịch vụ');expect(ai.diagnoseIncident).not.toHaveBeenCalled();});
 it('does not query services for an unconfirmed AI target',async()=>{const {prisma,ai}=setup();await resolveDiagnosis(prisma,ai,{imageUrl});expect(prisma.service.findMany).not.toHaveBeenCalled();});
 it('keeps customer description as a note rather than inferring a fault',async()=>{const {prisma,ai}=setup();const r=await resolveDiagnosis(prisma,ai,{imageUrl,description:'Máy có tiếng lạ'});expect(r.issueDescription).toBe('Máy có tiếng lạ');expect(ai.diagnoseIncident).toHaveBeenCalledWith(imageUrl,'',expect.any(String));});
});

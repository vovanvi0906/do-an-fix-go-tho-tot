import {resolveDiagnosis} from './diagnosis-resolver';
it('never accepts AI-produced services or visual evidence as a customer selection',async()=>{
 const prisma={serviceCategory:{findMany:async()=>[{id:'c',name:'C',slug:'c',basePrice:1}]},serviceTarget:{findMany:async()=>[{id:'t',categoryId:'c',name:'T',slug:'t'}]},service:{findMany:jest.fn()}};
 const ai={diagnoseIncident:async()=>({engine:'model',recognitionStatus:'RECOGNIZED',suggestedTargetId:'t',targetCandidates:[{targetId:'t',similarity:.3}],suggestedServiceId:'invented',visualAnalysis:{status:'detected',detections:[]}})};
 const result=await resolveDiagnosis(prisma,ai,{imageUrl:'https://res.cloudinary.com/demo/a.jpg'});
 expect(result.suggestedServiceId).toBeNull();expect(result).not.toHaveProperty('visualServiceSuggestions');expect(prisma.service.findMany).not.toHaveBeenCalled();
});

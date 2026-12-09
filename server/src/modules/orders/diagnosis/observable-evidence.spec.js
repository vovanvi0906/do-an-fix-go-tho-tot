import {resolveDiagnosis} from './diagnosis-resolver';
it('does not publish untrusted legacy damage proposals or query symptoms',async()=>{
 const prisma={serviceCategory:{findMany:async()=>[]},serviceTarget:{findMany:async()=>[]},symptom:{findMany:jest.fn()},symptomService:{findMany:jest.fn()}};
 const ai={diagnoseIncident:async()=>({engine:'model',recognitionStatus:'UNKNOWN',observableAnalysis:{status:'proposed',proposals:[{code:'crack'}]}})};
 const result=await resolveDiagnosis(prisma,ai,{imageUrl:'https://res.cloudinary.com/demo/a.jpg'});
 expect(result).not.toHaveProperty('observableAnalysis');expect(result).not.toHaveProperty('questions');expect(prisma.symptom.findMany).not.toHaveBeenCalled();expect(prisma.symptomService.findMany).not.toHaveBeenCalled();
});

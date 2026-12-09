const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validateFeedback}=require('./validate.cjs');
const id='043e30bc-6493-4f96-82b6-e6a2f26e4bf2';
const fixture=()=>({consent:true,scope:'INTERNAL_NO_IMAGES',testCaseId:'AI-DEVICE-001',actualTargetId:id,pipelineVersion:'fixgo-object-v1',top1TargetId:id,top3TargetIds:[id],recognitionStatus:'RECOGNIZED',userDecision:'CONFIRMED',selectedTargetId:id,returnedServiceIds:[],latencyMs:150,errorCategory:'NONE'});
test('requires explicit consent and never authorizes independent final evaluation',()=>{
 assert.equal(validateFeedback(fixture()).independentFinalTestEligible,false);
 assert.throws(()=>validateFeedback({...fixture(),consent:false}));
});
for(const field of ['imageUrl','image','photo','name','phone','email','notes'])test(`rejects ${field}`,()=>assert.throws(()=>validateFeedback({...fixture(),[field]:'private'})));
test('validates ranking, latency, version and selection state',()=>{
 for(const patch of [{top1TargetId:null},{latencyMs:NaN},{latencyMs:-1},{selectedTargetId:null},{pipelineVersion:'name with spaces'}]) assert.throws(()=>validateFeedback({...fixture(),...patch}));
});
test('allows unknown/manual corrections without claiming recognition accuracy',()=>{
 assert.equal(validateFeedback({...fixture(),actualTargetId:'OOD',top1TargetId:null,top3TargetIds:[],recognitionStatus:'UNKNOWN',userDecision:'NOT_SELECTED',selectedTargetId:null}).actualTargetId,'OOD');
});

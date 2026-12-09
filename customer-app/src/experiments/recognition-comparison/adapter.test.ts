import { it, expect } from "@jest/globals";
import { adaptOfflineComparison } from './adapter';
import { comparisonActivationStatus, recognitionComparisonConfig } from './config';
const id='043e30bc-6493-4f96-82b6-e6a2f26e4bf2';
const catalog=[{id,name:'DB name',categoryId:'8ba77998-c7aa-4b53-875f-b14b8fba78f7'}];
const full=()=>({scope:'RESEARCH_ONLY',confirmationRequired:true,servicesQueried:false,pipelineVersion:'locked-version',
 status:'AWAIT_CUSTOMER_CONFIRMATION',manualPickerRequired:false,candidates:[{targetId:id,nameVi:'untrusted label'}]});
const adapt=(p:any)=>adaptOfflineComparison('FULL_CATALOG',p,catalog,'locked-version');
it('stays disabled with no environment switch bypass',()=>{
 expect(recognitionComparisonConfig.enabled).toBe(false);
 expect(recognitionComparisonConfig.fullCatalogInternalActivationAllowed).toBe(false);
 expect(comparisonActivationStatus().enabled).toBe(false);
});
it('maps only catalog names and UUIDs and requires explicit confirmation',()=>{
 const r=adapt(full());expect(r.candidates).toEqual([{targetId:id,name:'DB name',categoryId:catalog[0].categoryId}]);
 expect(r.confirmationRequired).toBe(true);expect(r.servicesQueried).toBe(false);expect(r.manualPickerAvailable).toBe(true);
 expect(r).not.toHaveProperty('services');expect(r).not.toHaveProperty('price');
});
it('preserves unknown with manual selection',()=>expect(adapt({...full(),status:'UNKNOWN',manualPickerRequired:true,candidates:[]}).status).toBe('UNKNOWN'));
it.each([
 {pipelineVersion:'other'}, {scope:'PRODUCTION'}, {confirmationRequired:false}, {servicesQueried:true},
 {candidates:[{targetId:'invented'}]}, {candidates:[{targetId:id},{targetId:id}]}, {candidates:[null]},
 {status:'UNKNOWN'}, {manualPickerRequired:true}, {candidates:Array(4).fill({targetId:id})},
])('rejects untrusted or inconsistent envelope %p',patch=>expect(()=>adapt({...full(),...patch})).toThrow());
it('rejects duplicate catalog and wrong version',()=>{
 expect(()=>adaptOfflineComparison('FULL_CATALOG',full(),[...catalog,...catalog],'locked-version')).toThrow();
 expect(()=>adaptOfflineComparison('FULL_CATALOG',full(),catalog,'')).toThrow();
});
it.each(['CLIP_BASELINE','YOLO_V2_PREVIEW'] as const)('adapts %s observations without confirming',pipeline=>{
 const p={status:'suggested',targetCandidates:[{targetId:id}],modelVersion:'v2',experimentalPreview:true};
 expect(adaptOfflineComparison(pipeline,p,catalog,'v2').confirmationRequired).toBe(true);
 expect(()=>adaptOfflineComparison(pipeline,{...p,target:{id}},catalog,'v2')).toThrow();
 expect(()=>adaptOfflineComparison(pipeline,{...p,suggestedServiceId:'s'},catalog,'v2')).toThrow();
});
it('rejects YOLO without explicit preview provenance',()=>expect(()=>adaptOfflineComparison('YOLO_V2_PREVIEW',
 {status:'suggested',targetCandidates:[],modelVersion:'v2'},catalog,'v2')).toThrow());
it('accepts a real frozen CLI calibration response against the catalog snapshot',()=>{
 const fixture=require('../../../../docs/ai-object-detection-implementation/targeted-ai-readiness/evidence/real-cli-contract.json');
 const result=adaptOfflineComparison('FULL_CATALOG',fixture.response,fixture.catalog,fixture.expectedVersion);
 expect(result.candidates.map(c=>c.targetId)).toEqual(fixture.response.candidates.map((c:any)=>c.targetId));
 expect(result.confirmationRequired).toBe(true);
 expect(result.servicesQueried).toBe(false);
});

import { it, expect, jest, beforeEach } from '@jest/globals';
import { createScanFallback } from './scanFallback';
import { catalogService } from './catalogService';
jest.mock('./catalogService',()=>({catalogService:{getCategories:jest.fn(),getTargets:jest.fn()}}));
beforeEach(()=>{jest.clearAllMocks();jest.mocked(catalogService.getCategories).mockResolvedValue([{id:'c',name:'Điện',isActive:true}]);jest.mocked(catalogService.getTargets).mockResolvedValue([{id:'t',name:'Thiết bị',categoryId:'c',isActive:true},{id:'old',isActive:false}]);});
it('loads manual catalog without inventing services, prices or confirmed target',async()=>{
 const r=await createScanFallback('file:///image.jpg',{code:'ECONNABORTED'});
 expect(r.availableTargets).toHaveLength(1);expect(r.services).toBeUndefined();expect(r.availableServices).toEqual([]);
 expect(r.suggestedServiceId).toBeNull();expect(r.target).toBeUndefined();expect(r.confidence).toBeNull();
 expect(r.availableCategories).toEqual([{id:'c',name:'Điện'}]);expect(r.reasonCodes).toEqual(['SCAN_TIMEOUT']);
});
it('handles complete offline state with retry copy and empty catalog',async()=>{
 jest.mocked(catalogService.getCategories).mockRejectedValue(new Error('offline'));jest.mocked(catalogService.getTargets).mockRejectedValue(new Error('offline'));
 const r=await createScanFallback('file:///image.jpg',{code:'ERR_NETWORK'});
 expect(r.availableCategories).toEqual([]);expect(r.availableTargets).toEqual([]);expect(r.requiresManualSelection).toBe(true);
 expect(r.notes).not.toContain('file:///');
});

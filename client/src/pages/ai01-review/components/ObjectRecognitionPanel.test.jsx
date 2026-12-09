import React from 'react';
import {describe,it,expect,vi,beforeEach} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import ObjectRecognitionPanel from './ObjectRecognitionPanel';
import api from '../../../services/api/client';
import fixture from '../../../../../docs/ai-object-recognition/evidence/backend-integration.json';
vi.mock('../../../services/api/client',()=>({default:{post:vi.fn()}}));
beforeEach(()=>{cleanup();vi.clearAllMocks();});
describe('Object recognition Admin panel',()=>{
 it('shows only the two recommendation models and catalog status',()=>{
  render(<ObjectRecognitionPanel status={{models:{clip:true,yoloClassifier:true},catalog:{targetCount:70,visualTargetCount:66,version:'snapshot'}}}/>);
  expect(screen.getByText('CLIP ViT-B/32: Sẵn sàng')).toBeTruthy();expect(screen.getByText('YOLOv8n-cls FixGo: Sẵn sàng')).toBeTruthy();
  expect(screen.queryByText(/Crack Expert|General Observer/)).toBeNull();
 });
 it('uses the upload contract, then reads services only after a canonical target confirmation',async()=>{
  api.post.mockResolvedValueOnce({data:fixture.first}).mockResolvedValueOnce({data:fixture.confirmed});
  render(<ObjectRecognitionPanel status={{models:{clip:true,yoloClassifier:true}}}/>);
  const file=new File(['test input'], 'image.jpg',{type:'image/jpeg'});
  fireEvent.change(screen.getByLabelText('Ảnh kiểm thử đối tượng'),{target:{files:[file]}});
  fireEvent.click(screen.getByRole('button',{name:'Nhận diện đối tượng'}));
  await waitFor(()=>expect(api.post).toHaveBeenCalledTimes(1));
  expect(api.post.mock.calls[0][0]).toBe('/orders/diagnose-upload');expect(api.post.mock.calls[0][1].get('image')).toBe(file);
  await waitFor(()=>expect(screen.getByRole('button',{name:new RegExp(fixture.first.targetCandidates[0].targetName)})).toBeTruthy());
  fireEvent.click(screen.getByRole('button',{name:new RegExp(fixture.first.targetCandidates[0].targetName)}));
  await waitFor(()=>expect(screen.getByText(`Đã xác nhận: ${fixture.confirmed.target.name}`)).toBeTruthy());
  expect(api.post.mock.calls[1][1]).toEqual({imageUrl:fixture.first.imageUrl,answers:{targetId:fixture.first.targetCandidates[0].targetId}});
 });
 it('triggers manual AI catalog sync and handles unavailable status',async()=>{
  const onRefresh=vi.fn();
  api.post.mockResolvedValueOnce({data:{status:'synced',targetCount:70,version:'v123'}});
  render(<ObjectRecognitionPanel status={{models:{clip:true,yoloClassifier:true}}} onRefresh={onRefresh}/>);
  fireEvent.click(screen.getByRole('button',{name:'Đồng bộ catalog AI'}));
  await waitFor(()=>expect(screen.getByText(/Đã đồng bộ 70 đối tượng/)).toBeTruthy());
  expect(api.post).toHaveBeenCalledWith('/admin/services/targets/sync-ai');
  expect(onRefresh).toHaveBeenCalledTimes(1);
 });
});

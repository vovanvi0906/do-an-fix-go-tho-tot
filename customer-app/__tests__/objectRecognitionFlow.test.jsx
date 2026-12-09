import React,{useState} from 'react';
import {Animated} from 'react-native';
import {render,fireEvent,waitFor} from '@testing-library/react-native';
import {AiScanResultStep} from '../src/features/home/components/ai-scan/AiScanResultStep';
import {diagnoseIssueImage} from '../src/services/api/aiService';
import fixture from '../../docs/ai-object-recognition/evidence/backend-integration.json';
jest.mock('@expo/vector-icons',()=>({Ionicons:'Ionicons'}));
jest.mock('../src/services/api/aiService',()=>({diagnoseIssueImage:jest.fn()}));
jest.mock('../src/services/api/catalogService',()=>({catalogService:{getCategories:jest.fn(async()=>[]),getServicesPage:jest.fn(async()=>({items:[],hasMore:false}))}}));
const adapt=r=>({...r,categoryName:r.suggestedCategoryName,notes:r.message});
function Harness({initial=adapt(fixture.first),onBook}){
 const [result,setResult]=useState(initial);
 return <AiScanResultStep result={result} imageUri={initial.imageUrl} fadeAnim={new Animated.Value(1)} slideAnim={new Animated.Value(0)} onResultChange={setResult} onConfirm={()=>onBook(result)} onRetake={()=>{}}/>;
}
beforeEach(()=>{jest.clearAllMocks();diagnoseIssueImage.mockImplementation(async(_image,_note,answers)=>adapt(answers.serviceId?fixture.selected:fixture.confirmed));});
it('requires target confirmation and explicit catalog service selection before booking',async()=>{
 const onBook=jest.fn();const ui=render(<Harness onBook={onBook}/>);
 expect(ui.getAllByText(fixture.first.suggestedTargetName).length).toBeGreaterThanOrEqual(2);
 expect(ui.queryByText('Xác nhận dịch vụ')).toBeNull();fireEvent.press(ui.getByText('Đúng thiết bị này'));
 await waitFor(()=>expect(ui.getByLabelText(`Chọn dịch vụ ${fixture.confirmed.services[0].name}`)).toBeTruthy());
 expect(diagnoseIssueImage.mock.calls[0][2]).toEqual({targetId:fixture.confirmed.target.id});
 expect(ui.queryByText('Xác nhận dịch vụ')).toBeNull();fireEvent.press(ui.getByLabelText(`Chọn dịch vụ ${fixture.confirmed.services[0].name}`));
 await waitFor(()=>expect(ui.getByText('Xác nhận dịch vụ')).toBeTruthy());fireEvent.press(ui.getByText('Xác nhận dịch vụ'));
 expect(onBook).toHaveBeenCalledWith(expect.objectContaining({suggestedServiceId:fixture.selected.suggestedServiceId}));
 expect(diagnoseIssueImage.mock.calls[1][2]).toEqual({targetId:fixture.confirmed.target.id,categoryId:fixture.confirmed.target.categoryId,serviceId:fixture.confirmed.services[0].id});
});
it.each(['AMBIGUOUS','UNKNOWN','MODEL_UNAVAILABLE','INVALID_IMAGE'])('allows manual target selection without auto-booking for %s',async recognitionStatus=>{
 const onBook=jest.fn();const initial={...adapt(fixture.first),recognitionStatus,suggestedTargetId:null,suggestedTargetName:null,target:null,aiTargetOptions:[],targetCandidates:[],status:recognitionStatus==='MODEL_UNAVAILABLE'?'unavailable':'manual_selection'};
 const ui=render(<Harness initial={initial} onBook={onBook}/>);
 if(recognitionStatus==='AMBIGUOUS') expect(ui.getByText('CHƯA CHẮC CHẮN ĐỐI TƯỢNG')).toBeTruthy();
 else expect(ui.getByText('CHỌN ĐỐI TƯỢNG THỦ CÔNG')).toBeTruthy();
 expect(onBook).not.toHaveBeenCalled();expect(ui.queryByText('Xác nhận dịch vụ')).toBeNull();
 fireEvent.press(ui.getByText(fixture.confirmed.target.name));await waitFor(()=>expect(diagnoseIssueImage).toHaveBeenCalled());
 expect(diagnoseIssueImage.mock.calls[0][2]).toEqual({targetId:fixture.confirmed.target.id});
});

it.each([
 {target:null}, {requiresConfirmation:true}, {services:[]},
 {services:[{id:fixture.selected.suggestedServiceId,targetId:'foreign'}]},
])('does not expose booking handoff for an unconfirmed or inconsistent selection %j',patch=>{
 const onBook=jest.fn();const ui=render(<Harness initial={{...adapt(fixture.selected),...patch}} onBook={onBook}/>);
 expect(ui.queryByText('Xác nhận dịch vụ')).toBeNull();expect(onBook).not.toHaveBeenCalled();
});

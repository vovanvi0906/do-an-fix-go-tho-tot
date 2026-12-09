import React from 'react';
import {render,fireEvent,waitFor,act} from '@testing-library/react-native';
import DiagnosisChoices from './DiagnosisChoices';
import {diagnoseIssueImage} from '../../services/api/aiService';
jest.mock('../../services/api/aiService',()=>({diagnoseIssueImage:jest.fn()}));
jest.mock('../../services/api/catalogService',()=>({catalogService:{getCategories:jest.fn(async()=>[]),getServicesPage:jest.fn(async()=>({items:[],hasMore:false}))}}));
const result={imageUrl:'https://res.cloudinary.com/demo/a.jpg',suggestedCategoryId:'c',suggestedTargetId:'t',suggestedTargetName:'Tủ lạnh',target:{id:'t',name:'Tủ lạnh'},availableCategories:[{id:'c',name:'Điện lạnh'},{id:'other',name:'Điện'}],availableTargets:[{id:'t',name:'Tủ lạnh',categoryId:'c'}],services:[{id:'s',name:'Dịch vụ thực từ catalog',targetId:'t',basePrice:100}],questions:[{id:'symptom',label:'Triệu chứng?',options:[{label:'Đóng tuyết',value:'frost'}]}]};
beforeEach(()=>{jest.clearAllMocks();diagnoseIssueImage.mockResolvedValue({status:'suggested'});});
it('chooses a canonical service without sending symptoms',async()=>{
 const onResult=jest.fn();const screen=render(<DiagnosisChoices result={result} onResult={onResult}/>);
 expect(screen.queryByText('Đóng tuyết')).toBeNull();fireEvent.press(screen.getByText('Dịch vụ thực từ catalog'));
 await waitFor(()=>expect(onResult).toHaveBeenCalled());expect(diagnoseIssueImage).toHaveBeenCalledWith(result.imageUrl,'',{categoryId:'c',targetId:'t',serviceId:'s'});
});
it('retains failed selection for retry',async()=>{
 diagnoseIssueImage.mockRejectedValueOnce(new Error('Mất mạng')).mockResolvedValueOnce({status:'suggested'});
 const screen=render(<DiagnosisChoices result={result} onResult={jest.fn()}/>);fireEvent.press(screen.getByText('Dịch vụ thực từ catalog'));
 await waitFor(()=>expect(screen.getByText('Mất mạng')).toBeTruthy());fireEvent.press(screen.getByText('Thử lại'));
 await waitFor(()=>expect(diagnoseIssueImage).toHaveBeenCalledTimes(2));expect(diagnoseIssueImage.mock.calls[1][2]).toEqual(diagnoseIssueImage.mock.calls[0][2]);
});
it('category change clears target and service',async()=>{
 const screen=render(<DiagnosisChoices result={result} onResult={jest.fn()}/>);fireEvent.press(screen.getByText('Đổi / chọn danh mục'));fireEvent.press(screen.getByText('Điện'));
 await waitFor(()=>expect(diagnoseIssueImage).toHaveBeenCalledWith(result.imageUrl,'',{categoryId:'other'}));
});
it('blocks double taps and ignores responses for an old image',async()=>{
 let finish;diagnoseIssueImage.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));const onResult=jest.fn();
 const screen=render(<DiagnosisChoices result={result} imageUrl="file://old.jpg" onResult={onResult}/>);
 fireEvent.press(screen.getByText('Dịch vụ thực từ catalog'));fireEvent.press(screen.getByText('Dịch vụ thực từ catalog'));expect(diagnoseIssueImage).toHaveBeenCalledTimes(1);
 screen.rerender(<DiagnosisChoices result={{...result,imageUrl:'https://res.cloudinary.com/new.jpg'}} imageUrl="file://new.jpg" onResult={onResult}/>);
 await act(async()=>finish({status:'suggested'}));expect(onResult).not.toHaveBeenCalled();
});
it('requires explicit target confirmation before showing services',()=>{
 const screen=render(<DiagnosisChoices result={{...result,target:null}} onResult={jest.fn()}/>);
 expect(screen.queryByText('Dịch vụ thực từ catalog')).toBeNull();expect(screen.getByText('Đúng thiết bị này')).toBeTruthy();
});
it('preserves a manual note when selecting a service',async()=>{
 const screen=render(<DiagnosisChoices result={result} onResult={jest.fn()}/>);fireEvent.changeText(screen.getByLabelText('Ghi chú cho thợ'),'Cần hỗ trợ buổi sáng');fireEvent.press(screen.getByText('Dịch vụ thực từ catalog'));
 await waitFor(()=>expect(diagnoseIssueImage).toHaveBeenCalledWith(result.imageUrl,'Cần hỗ trợ buổi sáng',expect.objectContaining({serviceId:'s'})));
});

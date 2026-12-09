import React from 'react';
import {render} from '@testing-library/react-native';
import DiagnosisChoices from './DiagnosisChoices';
jest.mock('../../services/api/aiService',()=>({diagnoseIssueImage:jest.fn()}));
jest.mock('../../services/api/catalogService',()=>({catalogService:{getCategories:jest.fn(async()=>[])}}));
it('does not require or display old symptom questions',()=>{
 const ui=render(<DiagnosisChoices result={{availableCategories:[{id:'c',name:'C'}],availableTargets:[],target:{id:'t',name:'T'},services:[],questions:[{label:'Lỗi gì?',options:[{label:'Không hoạt động',value:'broken'}]}]}}/>);
 expect(ui.queryByText('Lỗi gì?')).toBeNull();expect(ui.queryByText('Không hoạt động')).toBeNull();expect(ui.getByText('Đối tượng này chưa có dịch vụ đang hoạt động.')).toBeTruthy();
});

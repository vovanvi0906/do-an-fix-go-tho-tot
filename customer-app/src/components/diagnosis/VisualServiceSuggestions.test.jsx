import React from 'react';
import {render} from '@testing-library/react-native';
import DiagnosisChoices from './DiagnosisChoices';
jest.mock('../../services/api/aiService',()=>({diagnoseIssueImage:jest.fn()}));
jest.mock('../../services/api/catalogService',()=>({catalogService:{getCategories:jest.fn(async()=>[])}}));
it('never displays legacy damage-derived services before target confirmation',()=>{
 const ui=render(<DiagnosisChoices result={{availableCategories:[{id:'c',name:'C'}],availableTargets:[],visualAnalysisStatus:'suggestions',visualServiceSuggestions:[{id:'bad',name:'Dịch vụ từ dấu hiệu cháy',targetId:'t'}]}}/>);
 expect(ui.queryByText('Dịch vụ từ dấu hiệu cháy')).toBeNull();expect(ui.getByText('Đổi / chọn danh mục')).toBeTruthy();
});

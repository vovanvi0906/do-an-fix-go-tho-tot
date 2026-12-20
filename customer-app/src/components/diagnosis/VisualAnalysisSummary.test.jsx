import React from 'react';
import {render} from '@testing-library/react-native';
import DiagnosisChoices from './DiagnosisChoices';
jest.mock('../../services/api/aiService',()=>({diagnoseIssueImage:jest.fn()}));
jest.mock('../../services/api/catalogService',()=>({catalogService:{getCategories:jest.fn(async()=>[])}}));
it('ignores obsolete sign overlays even if an older server sends proposals',()=>{
 const r={availableCategories:[{id:'c',name:'C'}],availableTargets:[],observableAnalysis:{status:'proposed',labelStatus:'AI_UNVERIFIED',proposals:[{name:'Vết nứt',xyxy:[0,0,1,1]}]}};
 const ui=render(<DiagnosisChoices result={r}/>);expect(ui.queryByText(/Vết nứt/)).toBeNull();expect(ui.getByRole('header', { name: 'Thiết bị & dịch vụ phù hợp' })).toBeTruthy();
});

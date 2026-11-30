import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { BankPicker } from './BankAccountParts';
jest.mock('../../services/api/apiClient',()=>({apiClient:{}}));
const banks=[{id:'vcb',code:'VCB',shortName:'Vietcombank',name:'Ngân hàng Ngoại thương Việt Nam'},{id:'mb',code:'MB',shortName:'MBBank',name:'Ngân hàng Quân đội'}];
test('shows the bank list immediately and searches by brand, code or unaccented full name',()=>{
 const onChange=jest.fn();const ui=render(<BankPicker banks={banks} value="" onChange={onChange}/>);
 fireEvent.press(ui.getByLabelText('Chọn ngân hàng'));
 expect(ui.getByText('Vietcombank')).toBeTruthy();expect(ui.getByText('MBBank')).toBeTruthy();
 for(const search of ['vietcombank','VCB','ngoai thuong']) {
  fireEvent.changeText(ui.getByLabelText('Tìm ngân hàng'),search);
  expect(ui.getByText('Vietcombank')).toBeTruthy();expect(ui.queryByText('MBBank')).toBeNull();
 }
 fireEvent.press(ui.getByLabelText(banks[0].name));expect(onChange).toHaveBeenCalledWith('vcb');
});

import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import BankAccountScreen from './BankAccountScreen';
import { bankAccountService as api } from './bankAccountService';
let mockUser;
jest.mock('../auth',()=>({useAuth:()=>({user:mockUser,isLoading:false})}));
jest.mock('expo-router',()=>({Redirect:()=>null,useRouter:()=>({back:jest.fn(),canGoBack:()=>true}),useFocusEffect:cb=>require('react').useEffect(cb,[cb])}));
jest.mock('expo-crypto',()=>({randomUUID:()=> '01234567-89ab-4cde-8f01-234567890abc'}));
jest.mock('../../services/socket/socketService',()=>({socketService:{on:jest.fn(),off:jest.fn()}}));
jest.mock('../../services/api/apiClient',()=>({apiClient:{get:jest.fn(),post:jest.fn()}}));
const bank={id:'bank-a',name:'Ngân hàng kiểm thử',code:'TEST',accountLengths:[12]};
const base={profileFullName:'Đặng Văn An',maskedPhone:null,maxAccounts:3,accounts:[]};
const version={id:'v1',bankId:bank.id,bankName:bank.name,maskedAccountNumber:'•••• 7890',holderName:'DANG VAN AN',status:'PENDING',updatedAt:'2026-11-30T00:00:00Z'};
const saved={...base,accounts:[{id:'account-a',revision:1,isActive:true,isDefault:false,current:null,latest:version}]};
beforeEach(()=>{jest.clearAllMocks();mockUser={id:'worker-a',role:'WORKER'};jest.spyOn(api,'getMine').mockResolvedValue(base);jest.spyOn(api,'getBanks').mockResolvedValue([bank]);jest.spyOn(api,'submit').mockResolvedValue(saved);jest.spyOn(api,'sendOtp');jest.spyOn(api,'uploadEvidence');});
afterEach(()=>jest.restoreAllMocks());
async function fill(ui){fireEvent.press(await ui.findByText('Thêm tài khoản ngân hàng'));fireEvent.press(ui.getByLabelText('Chọn ngân hàng'));fireEvent.press(ui.getByLabelText(bank.name));fireEvent.changeText(ui.getByLabelText('Số tài khoản ngân hàng'),'001234567890');fireEvent.press(ui.getByText('Kiểm tra thông tin'));fireEvent(ui.getByLabelText('Xác nhận thông tin tài khoản chính xác'),'valueChange',true);}
test('saves after confirmation without phone, proof or OTP and never marks verified',async()=>{
 const ui=render(<BankAccountScreen/>);await fill(ui);
 expect(ui.queryByText('Bằng chứng sở hữu')).toBeNull();expect(ui.queryByLabelText('Mã OTP FixGo')).toBeNull();
 fireEvent.press(ui.getByText('Xác nhận lưu'));await ui.findByText('Đã lưu tài khoản ngân hàng.');
 expect(api.submit).toHaveBeenCalledWith({bankId:bank.id,accountNumber:'001234567890',holderName:'DANG VAN AN',expectedRevision:0,clientRequestId:'01234567-89ab-4cde-8f01-234567890abc'});
 expect(api.sendOtp).not.toHaveBeenCalled();expect(api.uploadEvidence).not.toHaveBeenCalled();expect(ui.getByText('Đã lưu')).toBeTruthy();
});
test('waits for backend confirmation rather than showing premature success',async()=>{
 let complete;api.submit.mockImplementationOnce(()=>new Promise(resolve=>{complete=resolve;}));const ui=render(<BankAccountScreen/>);await fill(ui);fireEvent.press(ui.getByText('Xác nhận lưu'));
 expect(ui.queryByText('Đã lưu tài khoản ngân hàng.')).toBeNull();await act(async()=>{complete(saved);});expect(ui.getByText('Đã lưu tài khoản ngân hàng.')).toBeTruthy();
});
test('retains the same payload and request ID when retrying a failed save',async()=>{
 api.submit.mockRejectedValueOnce(new Error('Mất kết nối'));const ui=render(<BankAccountScreen/>);await fill(ui);fireEvent.press(ui.getByText('Xác nhận lưu'));await ui.findByText('Mất kết nối');fireEvent.press(ui.getByText('Xác nhận lưu'));await waitFor(()=>expect(api.submit).toHaveBeenCalledTimes(2));expect(api.submit.mock.calls[0][0]).toEqual(api.submit.mock.calls[1][0]);
});
test('a delayed save cannot show data from the previous signed-in user',async()=>{
 let complete;api.submit.mockImplementationOnce(()=>new Promise(resolve=>{complete=resolve;}));const ui=render(<BankAccountScreen/>);await fill(ui);fireEvent.press(ui.getByText('Xác nhận lưu'));mockUser={id:'worker-b',role:'WORKER'};ui.rerender(<BankAccountScreen/>);await act(async()=>{complete(saved);});await ui.findByText('Chưa có tài khoản ngân hàng');expect(ui.queryByText('Đã lưu tài khoản ngân hàng.')).toBeNull();
});

test('holder prefill and pasted Vietnamese names become uppercase without accents', async () => {
  const ui = render(<BankAccountScreen />);
  fireEvent.press(await ui.findByText('Thêm tài khoản ngân hàng'));
  expect(ui.getByLabelText('Tên chủ tài khoản').props.value).toBe('DANG VAN AN');
  fireEvent.changeText(ui.getByLabelText('Tên chủ tài khoản'), 'đặng văn ');
  expect(ui.getByLabelText('Tên chủ tài khoản').props.value).toBe('DANG VAN ');
  fireEvent.changeText(ui.getByLabelText('Tên chủ tài khoản'), 'đặng  văn an');
  expect(ui.getByLabelText('Tên chủ tài khoản').props.value).toBe('DANG VAN AN');
});

test('saves a bank holder different from the worker profile', async () => {
  const ui = render(<BankAccountScreen />);
  fireEvent.press(await ui.findByText('Thêm tài khoản ngân hàng'));
  fireEvent.press(ui.getByLabelText('Chọn ngân hàng'));
  fireEvent.press(ui.getByLabelText(bank.name));
  fireEvent.changeText(ui.getByLabelText('Số tài khoản ngân hàng'), '001234567890');
  fireEvent.changeText(ui.getByLabelText('Tên chủ tài khoản'), 'Võ Văn Vi');
  fireEvent.press(ui.getByText('Kiểm tra thông tin'));
  fireEvent(ui.getByLabelText('Xác nhận thông tin tài khoản chính xác'), 'valueChange', true);
  fireEvent.press(ui.getByText('Xác nhận lưu'));
  await waitFor(() => expect(api.submit).toHaveBeenCalledWith(expect.objectContaining({ holderName: 'VO VAN VI' })));
});

test('requires explicit confirmation before saving receiving details', async () => {
  const ui = render(<BankAccountScreen />);
  await fill(ui);
  fireEvent(ui.getByLabelText('Xác nhận thông tin tài khoản chính xác'), 'valueChange', false);
  fireEvent.press(ui.getByText('Xác nhận lưu'));
  expect(api.submit).not.toHaveBeenCalled();
  fireEvent(ui.getByLabelText('Xác nhận thông tin tài khoản chính xác'), 'valueChange', true);
  fireEvent.press(ui.getByText('Xác nhận lưu'));
  await waitFor(() => expect(api.submit).toHaveBeenCalledTimes(1));
});

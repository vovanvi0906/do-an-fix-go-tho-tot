import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import DetectionPreview from './DetectionPreview';
jest.mock('../../theme',()=>({useAppTheme:()=>({colors:{primary:'#123',textDark:'#000',textSub:'#555'}})}));
const object={id:'object-0',className:'water_pump',detectionConfidence:.9,xyxy:[.1,.2,.7,.8],targets:[{targetId:'t1',targetName:'Máy bơm'}]};
describe('Detector preview',()=>{
 it('shows multiple instances and returns selected business target',()=>{
  const select=jest.fn();const view=render(<DetectionPreview imageUrl="https://example.invalid/x.jpg" detections={[object,{...object,id:'object-1'}]} onSelectTarget={select} />);
  expect(view.getByText('Ảnh có nhiều đối tượng. Chọn đối tượng cần dịch vụ:')).toBeTruthy();
  fireEvent.press(view.getAllByText('Máy bơm')[1]);expect(select).toHaveBeenCalledWith('t1');
  expect(view.queryByText(/90%/)).toBeNull();
 });
 it('supports empty result without phantom boxes',()=>{
  const view=render(<DetectionPreview imageUrl="file:///x.jpg" />);
  expect(view.queryByTestId('detector-box-0')).toBeNull();
 });
 it('uses loaded image aspect ratio for normalized box overlay',()=>{
  const view=render(<DetectionPreview imageUrl="file:///x.jpg" detections={[object]} />);
  fireEvent(view.getByLabelText('Ảnh đối tượng đã chọn'),'load',{nativeEvent:{source:{width:800,height:400}}});
  expect(view.getByTestId('detector-box-0')).toBeTruthy();
 });
 it('disables selection while request is busy',()=>{
  const select=jest.fn();const view=render(<DetectionPreview imageUrl="file:///x.jpg" detections={[object]} busy onSelectTarget={select} />);
  fireEvent.press(view.getByText('Máy bơm'));expect(select).not.toHaveBeenCalled();
 });
 it('shows explicit RESEARCH_ONLY experimental badge only when experimentalPreview is enabled',()=>{
  const view=render(<DetectionPreview imageUrl="file:///x.jpg" detections={[object]} experimentalPreview onSelectTarget={jest.fn()} />);
  expect(view.getByText(/RESEARCH_ONLY/)).toBeTruthy();
 });
});

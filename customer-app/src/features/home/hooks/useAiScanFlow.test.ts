import { act, renderHook, waitFor } from '@testing-library/react-native';
import { it, expect, jest, beforeEach } from '@jest/globals';
import * as picker from 'expo-image-picker';
import { useAiScanFlow } from './useAiScanFlow';
import { diagnoseIssueImage } from '../../../services/api/aiService';
import { createScanFallback } from '../../../services/api/scanFallback';
jest.mock('expo-image-picker',()=>({requestCameraPermissionsAsync:jest.fn(),requestMediaLibraryPermissionsAsync:jest.fn(),launchCameraAsync:jest.fn(),launchImageLibraryAsync:jest.fn()}));
jest.mock('expo-haptics',()=>({impactAsync:jest.fn(async()=>{}),notificationAsync:jest.fn(async()=>{}),ImpactFeedbackStyle:{Medium:'medium'},NotificationFeedbackType:{Success:'success'}}));
jest.mock('../../../services/api/aiService',()=>({diagnoseIssueImage:jest.fn()}));
jest.mock('../../../services/api/scanFallback',()=>({createScanFallback:jest.fn()}));
const scan=jest.mocked(diagnoseIssueImage), fallback=jest.mocked(createScanFallback);
const imagePicker=jest.mocked(picker.launchCameraAsync), permission=jest.mocked(picker.requestCameraPermissionsAsync);
const response={status:'manual_selection',imageUrl:'https://res.cloudinary.com/photo.jpg'} as any;
const box={x:0,y:0,w:1,h:1};
beforeEach(()=>{jest.clearAllMocks();permission.mockResolvedValue({status:'granted'} as any);imagePicker.mockResolvedValue({canceled:false,assets:[{uri:'file:///photo.jpg'}]} as any);scan.mockResolvedValue(response);fallback.mockResolvedValue({...response,status:'unavailable'});});
it('camera → focus → real request contract → result, with no automatic confirmation',async()=>{
 const {result}=renderHook(()=>useAiScanFlow(true,jest.fn()));
 await act(async()=>{await result.current.handleLaunchCamera();});expect(result.current.modalStep).toBe('focus');
 await act(async()=>{result.current.confirmFocusAndScan(box);});
 expect(scan).toHaveBeenCalledWith('file:///photo.jpg','',{},box);
 await waitFor(()=>expect(result.current.modalStep).toBe('result'));expect(result.current.diagnosisResult).toBe(response);
});
it('ignores picker result after close',async()=>{
 let finish:(r:any)=>void=()=>{};imagePicker.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 const {result}=renderHook(()=>useAiScanFlow(true,jest.fn()));let pending:Promise<void>;
 await act(async()=>{pending=result.current.handleLaunchCamera();});
 act(()=>result.current.handleCloseModal());await act(async()=>{finish({canceled:false,assets:[{uri:'file:///stale.jpg'}]});await pending;});
 expect(result.current.modalStep).toBe('idle');expect(result.current.selectedImageUri).toBeNull();expect(scan).not.toHaveBeenCalled();
});
it('ignores inference after modal hides and resets on reopen',async()=>{
 let finish:(r:any)=>void=()=>{};scan.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 const {result,rerender}=renderHook(({visible})=>useAiScanFlow(visible,jest.fn()),{initialProps:{visible:true}});
 await act(async()=>{await result.current.handleLaunchCamera();});act(()=>result.current.confirmFocusAndScan(box));
 rerender({visible:false});await act(async()=>{finish(response);});rerender({visible:true});
 expect(result.current.modalStep).toBe('idle');expect(result.current.diagnosisResult).toBeNull();
});
it.each(['ECONNABORTED','ERR_NETWORK'])('preserves manual fallback for %s',async code=>{
 scan.mockRejectedValue(Object.assign(new Error('private transport detail'),{code}));
 const {result}=renderHook(()=>useAiScanFlow(true,jest.fn()));await act(async()=>{await result.current.handleLaunchCamera();});
 await act(async()=>{result.current.confirmFocusAndScan(box);});
 await waitFor(()=>expect(result.current.diagnosisResult?.status).toBe('unavailable'));
 expect(fallback).toHaveBeenCalledWith('file:///photo.jpg',expect.objectContaining({code}));
});
it('does not open camera after permission resolves following close',async()=>{
 let finish:(r:any)=>void=()=>{};permission.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 const {result}=renderHook(()=>useAiScanFlow(true,jest.fn()));let pending:Promise<void>;
 await act(async()=>{pending=result.current.handleLaunchCamera();});act(()=>result.current.handleCloseModal());
 await act(async()=>{finish({status:'granted'});await pending;});expect(imagePicker).not.toHaveBeenCalled();
});

it('ignores catalog fallback that finishes after close',async()=>{
 let finish:(r:any)=>void=()=>{};scan.mockRejectedValue(new Error('offline'));
 fallback.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 const {result}=renderHook(()=>useAiScanFlow(true,jest.fn()));
 await act(async()=>{await result.current.handleLaunchCamera();});
 await act(async()=>{result.current.confirmFocusAndScan(box);});
 await waitFor(()=>expect(fallback).toHaveBeenCalled());act(()=>result.current.handleCloseModal());
 await act(async()=>{finish({...response,status:'unavailable'});});
 expect(result.current.modalStep).toBe('idle');expect(result.current.diagnosisResult).toBeNull();
});

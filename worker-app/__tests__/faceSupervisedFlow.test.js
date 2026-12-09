import { AppState } from 'react-native';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { apiClient } from '../src/services/api/apiClient';
import { useFaceVerification } from '../src/features/face-verification/hooks/useFaceVerification';

jest.mock('../src/services/api/apiClient', () => ({ apiClient: { get: jest.fn(), post: jest.fn(), delete: jest.fn() } }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'synthetic-supervised-request' }));
jest.mock('expo-image-picker', () => ({ requestCameraPermissionsAsync: jest.fn(), launchCameraAsync: jest.fn(), CameraType: { front: 'front' } }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(AppState,'addEventListener').mockReturnValue({ remove: jest.fn() });
  ImagePicker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
  ImagePicker.launchCameraAsync.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///synthetic-supervised.jpg' }] });
  apiClient.get.mockResolvedValue({ enrollmentStatus:'NOT_ENROLLED',canEnroll:true,consentRequired:false,requiredConsentVersion:'v1',blockers:[] });
  apiClient.post.mockResolvedValueOnce({ id:'enrollment-session',nonce:'synthetic-nonce',purpose:'ENROLLMENT',orderId:null,templateVersion:1,expiresAt:new Date(Date.now()+120000).toISOString() })
    .mockResolvedValueOnce({ enrolled:true,trusted:false,pendingIdentityReview:true,verified:false });
});

it('saved pending enrollment is acknowledged without claiming identity verification or trusted template',async()=>{
  const h=renderHook(()=>useFaceVerification(undefined,undefined,'enrollment'));
  await waitFor(()=>expect(h.result.current.loadingStatus).toBe(false));
  await act(async()=>h.result.current.takeSelfie(true));
  apiClient.get.mockResolvedValue({ enrollmentStatus:'PENDING_IDENTITY_REVIEW',templateVersion:1,canEnroll:false,canVerifyOrder:false,trusted:false });
  await act(async()=>h.result.current.verify());
  expect(h.result.current.result).toMatchObject({enrolled:true,trusted:false,verified:false});
  expect(h.result.current.result.message).toContain('Chưa thể xác thực theo đơn');
  expect(h.result.current.status.canVerifyOrder).toBe(false);
  h.unmount();
});

it('a pending result for a different template version never confirms enrollment',async()=>{
  const h=renderHook(()=>useFaceVerification(undefined,undefined,'enrollment'));
  await waitFor(()=>expect(h.result.current.loadingStatus).toBe(false));
  await act(async()=>h.result.current.takeSelfie(true));
  apiClient.get.mockResolvedValue({enrollmentStatus:'PENDING_IDENTITY_REVIEW',templateVersion:2,canEnroll:false});
  await act(async()=>h.result.current.verify());
  expect(h.result.current.result.verified).toBe(false);
  expect(h.result.current.result.enrolled).not.toBe(true);
  h.unmount();
});

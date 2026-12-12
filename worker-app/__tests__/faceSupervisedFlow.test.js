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

it('remote enrollment requires a document and sends it together with the exact face capture and image consent', async () => {
  const append = jest.spyOn(FormData.prototype, 'append');
  apiClient.get.mockResolvedValue({ enrollmentStatus: 'NOT_ENROLLED', canEnroll: true, requiredConsentVersion: 'v1', enrollmentMethod: 'REMOTE_IDENTITY_REVIEW', blockers: [] });
  ImagePicker.launchCameraAsync.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///synthetic-document-cropped.jpg' }] });
  const h = renderHook(() => useFaceVerification(undefined, undefined, 'enrollment'));
  await waitFor(() => expect(h.result.current.loadingStatus).toBe(false));
  await act(async () => h.result.current.takeSelfie(true));
  expect(apiClient.post).not.toHaveBeenCalled();
  await act(async () => h.result.current.takeDocument(true));
  expect(h.result.current.documentUri).toBe('file:///synthetic-document-cropped.jpg');
  await act(async () => h.result.current.takeSelfie(true));
  apiClient.get.mockResolvedValue({ enrollmentStatus: 'PENDING_IDENTITY_REVIEW', templateVersion: 1, canEnroll: false });
  await act(async () => h.result.current.verify(true));
  const capture = apiClient.post.mock.calls.find(([url]) => url.endsWith('/capture'));
  expect(capture).toBeDefined();
  expect(append.mock.calls).toEqual(expect.arrayContaining([
    ['evidenceConsent', 'true'],
    ['identityDocument', expect.objectContaining({ uri: 'file:///synthetic-document-cropped.jpg' })],
    ['image', expect.objectContaining({ uri: 'file:///synthetic-supervised.jpg' })],
  ]));
  append.mockRestore();
  expect(h.result.current.documentUri).toBeNull();
  expect(h.result.current.imageUri).toBeNull();
  h.unmount();
});

it('unchecking image consent before submission prevents remote upload', async () => {
  apiClient.get.mockResolvedValue({ enrollmentStatus: 'NOT_ENROLLED', canEnroll: true, enrollmentMethod: 'REMOTE_IDENTITY_REVIEW', blockers: [] });
  const h = renderHook(() => useFaceVerification(undefined, undefined, 'enrollment'));
  await waitFor(() => expect(h.result.current.loadingStatus).toBe(false));
  await act(async () => h.result.current.takeDocument(true));
  await act(async () => h.result.current.takeSelfie(true));
  await act(async () => h.result.current.verify(false));
  expect(apiClient.post.mock.calls.some(([url]) => url.endsWith('/capture'))).toBe(false);
  h.unmount();
});

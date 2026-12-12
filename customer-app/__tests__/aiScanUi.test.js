import React from 'react';
import { Animated, ScrollView } from 'react-native';
import { AiScanResultStep } from '../src/features/home/components/ai-scan/AiScanResultStep';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/services/api/catalogService', () => ({
  catalogService: { getCategories: jest.fn(async () => []), getServicesPage: jest.fn(async () => ({ items: [], hasMore: false })) },
}));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: 'file:///tmp/broken-ac.jpg' }],
  })),
}));

jest.mock('../src/services/api/aiService', () => ({
  diagnoseIssueImage: jest.fn(async (_uri, _note, answers = {}) => {
    const target = { id: 'target-ac', name: 'Máy lạnh', categoryId: 'cat-03' };
    const service = { id: 'svc-01', targetId: target.id, name: 'Vệ sinh máy lạnh treo tường', basePrice: 150000 };
    const confirmed = !!answers.targetId;
    return {
      status: answers.serviceId ? 'suggested' : 'needs_more_info', imageUrl: 'file:///tmp/broken-ac.jpg',
      categoryName: 'Điện lạnh', suggestedCategoryId: 'cat-03', suggestedTargetId: target.id,
      suggestedTargetName: target.name, target: confirmed ? target : null, requiresConfirmation: !confirmed,
      suggestedServiceId: answers.serviceId || null, suggestedServiceName: answers.serviceId ? service.name : null,
      detectedLabels: [], availableCategories: [], availableTargets: [target],
      services: confirmed ? [service] : [], availableServices: confirmed ? [service] : [],
    };
  }),
}));

import AiBanner from '../src/features/home/components/AiBanner';
import AiScanModal from '../src/features/home/components/AiScanModal';

describe('Redesigned AI Scan Banner & Modal', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders redesigned AiBanner and handles scan button press', async () => {
    const onScanPress = jest.fn();
    const ui = render(<AiBanner onScanPress={onScanPress} />);

    expect(ui.getByText('Kết quả gợi ý không thay thế việc kiểm tra trực tiếp của thợ.')).toBeTruthy();
    expect(ui.getByText('Tìm dịch vụ bằng ảnh')).toBeTruthy();
    expect(ui.getByText('Chụp hoặc chọn ảnh')).toBeTruthy();
    expect(ui.getByLabelText('Ảnh minh họa máy lạnh trong khung quét AI')).toBeTruthy();
    // Flush the OS reduced-motion preference read before interacting.
    await waitFor(() => expect(ui.getByTestId('ai-scan-beam', { includeHiddenElements: true })).toBeTruthy());

    fireEvent.press(ui.getByLabelText('Bắt đầu quét ảnh để AI đề xuất dịch vụ'));
    expect(onScanPress).toHaveBeenCalledTimes(1);
  });

  it('opens AiScanModal, picks an image from library, scans, and confirms booking', async () => {
    const onClose = jest.fn();
    const onConfirmBooking = jest.fn();
    const ui = render(<AiScanModal visible onClose={onClose} onConfirmBooking={onConfirmBooking} />);
    await act(async () => {});

    expect(ui.getByText('AI Đề Xuất Dịch Vụ')).toBeTruthy();
    expect(ui.getByText('Mở máy ảnh')).toBeTruthy();

    fireEvent.press(ui.getByText('Chọn từ thư viện ảnh'));

    await waitFor(() => {
      expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(ui.getByText('Cắt ảnh & Quét AI')).toBeTruthy();
    });
    fireEvent.press(ui.getByText('Focus gần'));
    fireEvent.press(ui.getByText('Cắt ảnh & Quét AI'));

    await waitFor(() => expect(ui.getByText('Đúng thiết bị này')).toBeTruthy());
    expect(ui.queryByText('Xác nhận dịch vụ')).toBeNull();
    fireEvent.press(ui.getByText('Đúng thiết bị này'));
    await waitFor(() => expect(ui.getByLabelText('Chọn dịch vụ Vệ sinh máy lạnh treo tường')).toBeTruthy());
    expect(ui.queryByText('Xác nhận dịch vụ')).toBeNull();
    fireEvent.press(ui.getByLabelText('Chọn dịch vụ Vệ sinh máy lạnh treo tường'));
    await waitFor(() => expect(ui.getByText('Xác nhận dịch vụ')).toBeTruthy());

    fireEvent.press(ui.getByText('Xác nhận dịch vụ'));
    expect(onConfirmBooking).toHaveBeenCalledWith(expect.objectContaining({
      suggestedServiceId: 'svc-01',
    }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});


it('reveals expanded categories after layout without scrolling on unrelated updates or collapse', () => {
  const result = {
    status: 'needs_more_info', categoryName: 'Sửa nước', suggestedCategoryId: 'water',
    availableCategories: [{ id: 'water', name: 'Sửa nước' }, { id: 'electric', name: 'Sửa điện' }],
    availableTargets: [],
  };
  const ui = render(<AiScanResultStep result={result} imageUri="file:///photo.jpg" fadeAnim={new Animated.Value(1)} slideAnim={new Animated.Value(0)} onResultChange={jest.fn()} onConfirm={jest.fn()} onRetake={jest.fn()} />);
  const scroll = ui.UNSAFE_getByType(ScrollView);
  const scrollToEnd = jest.spyOn(scroll.instance, 'scrollToEnd').mockImplementation(() => {});
  fireEvent(scroll, 'contentSizeChange', 400, 900);
  expect(scrollToEnd).not.toHaveBeenCalled();
  fireEvent.press(ui.getByText('Đổi / chọn danh mục'));
  expect(ui.getByText('Sửa điện')).toBeTruthy();
  expect(scrollToEnd).not.toHaveBeenCalled();
  fireEvent(scroll, 'contentSizeChange', 400, 1040);
  expect(scrollToEnd).toHaveBeenCalledWith({ animated: true });
  fireEvent(scroll, 'contentSizeChange', 400, 1100);
  expect(scrollToEnd).toHaveBeenCalledTimes(1);
  fireEvent.press(ui.getByText('Đổi / chọn danh mục'));
  fireEvent(scroll, 'contentSizeChange', 400, 900);
  expect(scrollToEnd).toHaveBeenCalledTimes(1);
  scrollToEnd.mockRestore();
});
